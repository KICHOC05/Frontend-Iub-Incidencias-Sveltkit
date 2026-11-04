import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const aux = process.env.AUX_API_URL || 'http://127.0.0.1:3000';
const output = new URL('../.svelte-kit/qa/', import.meta.url); await mkdir(output, { recursive: true });
const id = n => `90000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let account = 'A', auxFailure = 0, mutationFailure = 0, hold = false, heldRoute;
const errors = [], calls = [], writes = [];
const profiles = {
    A: { public_id: id(1), nombre: 'Ana', apellido: 'IUB', correo: 'admin@example.com', roles: [{ codigo: 'ADMINISTRADOR', nombre: 'Administrador' }], estado: true },
    B: { public_id: id(2), nombre: 'Marisol', apellido: 'IUB', correo: 'estudiante@example.com', roles: [{ codigo: 'ESTUDIANTE', nombre: 'Estudiante' }], estado: true }
};
const make = (n, owner = 'A') => ({ public_id: id(100 + n), usuario_public_id: profiles[owner].public_id, tipo_destinatario: owner === 'A' ? 'ADMINISTRADOR' : 'PERSONAL',
    payload: { titulo: owner === 'A' ? `Nueva incidencia ${n}` : 'Tu incidencia fue registrada', mensaje: n === 1 ? '<img src="https://evil.example/x" onerror="alert(1)">' : 'Se registró un reporte en el campus.', folio: `IUB-AVISO-${n}`, ubicacion_nombre: 'Laboratorio de Sistemas', incidencia_public_id: id(900), url: 'https://evil.example' },
    canal: 'WEB', estado: 1, estado_envio: 'DISPONIBLE', leida_en: null, creado: '2026-11-04T12:00:00Z' });
const inbox = { A: Array.from({ length: 25 }, (_, index) => make(index + 1)), B: [make(70, 'B')] };
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
const page = await context.newPage(); page.setDefaultTimeout(15000);
await page.clock.install();
page.on('pageerror', error => errors.push(error.message));
const visible = locator => locator.waitFor({ state: 'visible' });
const shot = name => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
const pass = message => console.log('OK: ' + message);
await context.route(`${api}/**`, async route => {
    const req = route.request(), path = new URL(req.url()).pathname;
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = body => route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (path === '/api/v1/auth/login') return reply({ access_token: `notification-token-${account}`, token_type: 'bearer', expires_in: 3600 });
    if (path === '/api/v1/auth/me') return reply(profiles[account]);
    if (path === '/api/v1/users') return reply({ items: [], total: 0, page: 1, page_size: 5 });
    if (path === '/health') return reply({ status: 'ok' });
    if (path === '/api/v1/incidencias/' + id(900)) return reply({ public_id: id(900), titulo: 'Luminaria averiada', folio: 'IUB-AVISO-1', estado_incidencia_nombre: 'Abierta', estado: true, es_final: false, prioridad_nombre: 'Alta', prioridad_nivel: 1, categoria_nombre: 'Electricidad', reportado_por_nombre: 'Marisol IUB', reportado_por_correo: profiles.B.correo, edificio_nombre: 'Edificio A', ubicacion_codigo: 'LAB-201', ubicacion_nombre: 'Laboratorio', piso: '2', tipo: 'Laboratorio', qr_public_id: id(901), creado: '2026-11-04T12:00:00Z', actualizado: '2026-11-04T12:00:00Z', resuelta_en: null, descripcion: 'La luz no enciende.' });
    errors.push('API principal inesperada: ' + path); return route.abort();
});
await context.route(`${aux}/**`, async route => {
    const req = route.request(), url = new URL(req.url());
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, PATCH, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        assert.ok(!req.headers()['x-aux-service-key']);
        assert.ok(['GET', 'PATCH'].includes(req.method()));
        const owner = req.headers().authorization?.endsWith('-B') ? 'B' : 'A';
        assert.equal(req.headers().authorization, `Bearer notification-token-${owner}`);
        calls.push({ owner, path: url.pathname, method: req.method(), query: Object.fromEntries(url.searchParams) });
        if (hold && owner === 'A' && url.pathname.endsWith('/resumen')) { hold = false; heldRoute = { route, headers }; return; }
        if (auxFailure) return reply(auxFailure, { detail: `Servicio auxiliar de prueba ${auxFailure}` });
        const active = inbox[owner].filter(item => item.estado === 1);
        if (url.pathname.endsWith('/resumen')) return reply(200, { total: active.length, no_leidas: active.filter(item => !item.leida_en).length });
        const match = url.pathname.match(/\/([0-9a-f-]+)\/(lectura|estado)$/);
        if (match && req.method() === 'PATCH') {
            const body = req.postDataJSON(); writes.push({ id: match[1], operation: match[2], body });
            if (mutationFailure) { const status = mutationFailure; mutationFailure = 0; return reply(status, { detail: 'No fue posible actualizar el aviso' }); }
            const item = active.find(item => item.public_id === match[1]); assert.ok(item);
            if (match[2] === 'lectura') { assert.equal(typeof body.leida, 'boolean'); item.leida_en = body.leida ? '2026-11-04T12:01:00Z' : null; return reply(200, { public_id: item.public_id, leida_en: item.leida_en }); }
            assert.deepEqual(body, { estado: 0 }); item.estado = 0; return reply(200, { public_id: item.public_id, estado: 0 });
        }
        assert.equal(url.pathname, '/api/v1/aux/notificaciones');
        const items = url.searchParams.get('solo_no_leidas') === 'true' ? active.filter(item => !item.leida_en) : active;
        const limit = Number(url.searchParams.get('limit') || 20), offset = Number(url.searchParams.get('offset') || 0);
        return reply(200, { items: items.slice(offset, offset + limit), total: items.length, no_leidas: active.filter(item => !item.leida_en).length, limit, offset });
    } catch (error) { errors.push(error.message); await route.abort(); }
});
async function login() {
    await page.getByLabel('Correo electrónico', { exact: true }).fill(profiles[account].correo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClavePrueba123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
}
try {
    await page.goto(`${base}/notificaciones`); await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    assert.equal(calls.length, 0);
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click(); await login();
    await visible(page.getByRole('heading', { name: 'Notificaciones', exact: true }));
    await visible(page.getByRole('article', { name: 'Nueva incidencia 1', exact: true }));
    await visible(page.getByRole('link', { name: 'Abrir notificaciones, 25 sin leer', exact: true }));
    assert.equal(await page.locator('img[src*="evil.example"], a[href*="evil.example"]').count(), 0);
    await shot('notificaciones-admin-desktop.png');
    const first = page.getByRole('article', { name: 'Nueva incidencia 1', exact: true });
    await first.getByRole('button', { name: 'Marcar leída', exact: true }).click();
    await visible(first.getByRole('button', { name: 'Marcar no leída', exact: true }));
    assert.equal(inbox.A[0].estado, 1);
    await first.getByRole('button', { name: 'Marcar no leída', exact: true }).click();
    await visible(first.getByRole('button', { name: 'Marcar leída', exact: true }));
    await first.getByRole('button', { name: 'Archivar', exact: true }).click();
    await first.waitFor({ state: 'hidden' }); assert.equal(inbox.A[0].estado, 0);
    pass('Campana, historial propio, lectura y archivo independientes; payload escapado y enlaces limitados');
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await visible(page.getByText(/Página 2 de/));
    assert.equal(calls.findLast(call => call.path === '/api/v1/aux/notificaciones').query.offset, '20');
    await page.getByLabel('Mostrar', { exact: true }).selectOption({ label: 'Sólo no leídas' });
    await page.getByRole('button', { name: 'Filtrar', exact: true }).click();
    await visible(page.getByText(/Página 1 de/));
    assert.equal(calls.findLast(call => call.path === '/api/v1/aux/notificaciones').query.solo_no_leidas, 'true');
    const second = page.getByRole('article', { name: 'Nueva incidencia 2', exact: true });
    mutationFailure = 503; const before = writes.length;
    await second.getByRole('button', { name: 'Marcar leída', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'No fue posible actualizar' }));
    assert.equal(writes.length, before + 1); assert.equal(inbox.A[1].leida_en, null);
    for (const status of [401, 503]) {
        auxFailure = status;
        await page.getByRole('button', { name: 'Actualizar', exact: true }).click();
        await visible(page.getByRole('alert').filter({ hasText: `auxiliar de prueba ${status}` }));
        assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    }
    auxFailure = 0;
    await page.getByRole('button', { name: 'Reintentar notificaciones', exact: true }).click();
    await visible(second);
    pass('Paginación, no leídas y errores 401/503 auxiliares no invalidan la sesión principal');

    let count = calls.filter(call => call.path.endsWith('/resumen')).length;
    await page.clock.fastForward(30001);
    await page.waitForFunction(() => document.querySelector('.notification-bell'));
    assert.ok(calls.filter(call => call.path.endsWith('/resumen')).length > count);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    count = calls.length; await page.clock.fastForward(60001); assert.equal(calls.length, count);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await visible(second);
    pass('Actualización cada 30 segundos, pausada en segundo plano');
    for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }
    await shot('notificaciones-mobile.png');
    await page.setViewportSize({ width: 1440, height: 1080 });
    await second.getByRole('link', { name: 'Ver incidencia', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Luminaria averiada', exact: true }));
    hold = true;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    for (let i = 0; i < 30 && !heldRoute; i++) await new Promise(resolve => setTimeout(resolve, 20));
    assert.ok(heldRoute);
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Bienvenido de nuevo', exact: true }));
    assert.equal(await page.locator('.notification-counter').count(), 0);
    account = 'B'; await login();
    await page.getByRole('link', { name: /^Abrir notificaciones/ }).click();
    await visible(page.getByRole('article', { name: 'Tu incidencia fue registrada', exact: true }));
    await heldRoute.route.fulfill({ status: 200, headers: heldRoute.headers, contentType: 'application/json', body: JSON.stringify({ total: 99, no_leidas: 99 }) }).catch(() => {});
    await visible(page.getByRole('link', { name: 'Abrir notificaciones, 1 sin leer', exact: true }));
    assert.equal(await page.getByRole('article', { name: /Nueva incidencia/ }).count(), 0);
    assert.equal(await page.getByRole('link', { name: 'Ver incidencia', exact: true }).count(), 0);
    pass('Admin abre el reporte; cambio de usuario borra avisos anteriores e ignora respuestas tardías');
    assert.deepEqual(errors, []); console.log('Pruebas de notificaciones aprobadas con API interceptada.');
} catch (error) { await shot('notificaciones-error.png'); console.error('ERRORES', errors); console.error('PANTALLA', await page.locator('main').innerText()); throw error; }
finally { await context.close(); await browser.close(); }
