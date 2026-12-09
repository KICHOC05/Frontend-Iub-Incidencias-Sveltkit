import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const token = 'powerbi-token';
const reportId = '80000000-0000-4000-8000-000000000001';
const workspaceId = '80000000-0000-4000-8000-000000000002';
const tenantId = '80000000-0000-4000-8000-000000000003';
const embedUrl = `https://app.powerbi.com/reportEmbed?reportId=${reportId}&autoAuth=true&ctid=${tenantId}`;
const config = { report_id: reportId, workspace_id: workspaceId, tenant_id: tenantId, embed_url: embedUrl };
let role = 'ADMINISTRADOR';
let embedFailure = 0;
let badConfig = false;
let meUnauthorized = false;
const embedReads = [];
const errors = [];

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
await mockAuxiliary(context);
const page = await context.newPage();
page.setDefaultTimeout(15000);
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
        errors.push(`consola: ${message.text()}`);
    }
});
const visible = (locator) => locator.waitFor({ state: 'visible' });
const pass = (message) => console.log(`OK: ${message}`);
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
const alerta = (texto) => page.locator('[role="alert"], [role="status"]').filter({ hasText: texto });

await context.route(`${api}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const headers = {
        'access-control-allow-origin': new URL(base).origin,
        'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers': 'Authorization, Content-Type, Accept'
    };
    const reply = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === '/api/v1/auth/login') {
            const form = new URLSearchParams(req.postData());
            assert.equal(form.get('username'), 'admin@example.com');
            return reply(200, { access_token: token, token_type: 'bearer', expires_in: 3600 });
        }
        if (url.pathname === '/api/v1/auth/me') {
            if (meUnauthorized) return reply(401, { detail: 'No fue posible validar las credenciales' });
            return reply(200, {
                nombre: 'Ana', apellido: 'Admin', correo: 'admin@example.com',
                rol: { codigo: role, nombre: role }, roles: [{ codigo: role, nombre: role }]
            });
        }
        assert.equal(req.headers().authorization, `Bearer ${token}`);
        if (url.pathname === '/api/v1/powerbi/embed-config') {
            embedReads.push(req.headers().authorization);
            if (embedFailure) {
                const status = embedFailure;
                embedFailure = 0;
                return reply(status, { detail: 'La integración de Power BI no está configurada' });
            }
            if (badConfig) return reply(200, { ...config, embed_url: 'https://example.com/reportEmbed' });
            return reply(200, config);
        }
        throw new Error(`Solicitud inesperada: ${req.method()} ${url.pathname}`);
    } catch (error) {
        errors.push(error.message);
        await route.abort();
    }
});

await context.route('https://app.powerbi.com/**', (route) => route.fulfill({
    status: 200,
    contentType: 'text/html',
    body: '<!doctype html><html><head><title>Power BI Secure Embed</title></head><body><main>Secure Embed de prueba</main></body></html>'
}));

const login = async () => {
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill('admin@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveAdmin123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Dashboard de incidencias', exact: true }));
};

try {
    await page.goto(`${base}/dashboard-incidencias`);
    await login();
    await visible(page.locator('.desktop-sidebar a[href="/dashboard-incidencias"]'));
    const iframe = page.locator('.powerbi-frame');
    await visible(iframe);
    await page.frameLocator('.powerbi-frame').getByText('Secure Embed de prueba').waitFor();
    assert.equal(await iframe.getAttribute('src'), embedUrl);
    assert.equal(embedReads.length, 1);
    assert.equal(embedReads[0], `Bearer ${token}`);
    assert.notEqual(await iframe.getAttribute('allowfullscreen'), null);
    assert.match(await iframe.getAttribute('allow'), /fullscreen/);
    await visible(page.getByRole('button', { name: 'Pantalla completa', exact: true }));
    pass('1. ADMIN ve el menú y el iframe Secure Embed con la URL del backend');

    for (const code of ['RESPONSABLE', 'DOCENTE', 'ESTUDIANTE']) {
        role = code;
        const antes = embedReads.length;
        await page.reload();
        await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores' }));
        assert.equal(await page.locator('.desktop-sidebar a[href="/dashboard-incidencias"]').isVisible(), false);
        assert.equal(embedReads.length, antes);
    }
    pass('2. Roles no administradores no ven el menú ni acceden por URL directa');

    role = 'ADMINISTRADOR';
    embedFailure = 500;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'No se pudo cargar el dashboard' }));
    await visible(page.getByText('No fue posible cargar la configuración del dashboard. Intenta nuevamente.', { exact: true }));
    assert.equal(await page.locator('.powerbi-frame').count(), 0);
    await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
    await visible(page.locator('.powerbi-frame'));
    pass('3. Error de conexión y reintento exitoso');

    embedFailure = 403;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Acceso no autorizado' }));
    await visible(page.getByText('Tu cuenta no tiene permisos para visualizar el dashboard de incidencias.', { exact: true }));
    assert.equal(await page.locator('.powerbi-frame').count(), 0);
    assert.notEqual(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    pass('4. Respuesta 403 muestra acceso no autorizado sin romper la vista');

    embedFailure = 503;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Informe no disponible' }));
    await visible(page.getByText('La integración de Power BI no está configurada en el servidor. Contacta al administrador del sistema.', { exact: true }));
    assert.equal(await page.locator('.powerbi-frame').count(), 0);
    await visible(page.getByRole('button', { name: 'Reintentar', exact: true }));
    pass('5. Respuesta 503 muestra informe no disponible');

    badConfig = true;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Informe no disponible' }));
    await visible(page.getByText('La configuración del informe de Power BI está incompleta o no es válida. Contacta al administrador del sistema.', { exact: true }));
    assert.equal(await page.locator('.powerbi-frame').count(), 0);
    badConfig = false;
    pass('6. URL de embed no segura se rechaza sin renderizar el iframe');

    embedFailure = 401;
    await page.reload();
    await visible(alerta('Tu sesión ya no es válida'));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    pass('7. Respuesta 401 cierra la sesión y redirige al acceso');

    await login();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Dashboard de incidencias', exact: true }));
    const mobileFrame = page.locator('.powerbi-frame');
    await visible(mobileFrame);
    const box = await mobileFrame.boundingBox();
    assert.ok(box.width <= 391);
    assert.ok(box.height >= 300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, `desbordamiento horizontal de ${overflow}px`);
    await visible(page.getByRole('button', { name: 'Pantalla completa', exact: true }));
    await shot('powerbi-movil.png');
    assert.deepEqual(errors, []);
    pass('8. Vista móvil sin desbordamiento horizontal y sin errores de consola');
    console.log('Pruebas de Power BI aprobadas con API interceptada.');
} catch (error) {
    await shot('powerbi-error.png').catch(() => {});
    console.error('ERRORES', errors);
    console.error('PANTALLA', await page.locator('main').innerText());
    throw error;
} finally {
    await context.close();
    await browser.close();
}
