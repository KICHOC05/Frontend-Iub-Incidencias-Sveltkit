import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
// API interceptada: no se consulta ni modifica la BD real.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const id = (n) => `50000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const audit = (n) => ({ public_id: id(n), estado: true, creado: '2026-11-03T12:00:00Z', actualizado: '2026-11-03T12:00:00Z' });
const data = {
    'categorias-incidencia': [{ ...audit(1), codigo: 'AGUA', nombre: 'Agua', descripcion: null }],
    prioridades: [{ ...audit(2), codigo: 'BAJA', nombre: 'Baja', nivel: 2 }, { ...audit(3), codigo: 'ALTA', nombre: 'Alta', nivel: 1 }, { ...audit(4), codigo: 'ANTIGUA', nombre: 'Antigua', nivel: 3, estado: false }],
    'estados-incidencia': [{ ...audit(5), codigo: 'ABIERTA', nombre: 'Abierta', orden: 1, es_final: false }]
};
let role = 'ADMINISTRADOR', nextId = 10, failure = null;
const writes = [], reads = [], errors = [];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
await mockAuxiliary(context);
const page = await context.newPage();
page.setDefaultTimeout(15000);
page.on('pageerror', (error) => errors.push(error.message));
const visible = (locator) => locator.waitFor({ state: 'visible' });
const dialog = (title) => page.getByRole('dialog', { name: title, exact: true });
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
const pass = (message) => console.log('OK: ' + message);
await context.route(`${api}/**`, async (route) => {
    const req = route.request(), url = new URL(req.url());
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === '/api/v1/auth/login') return reply(200, { access_token: 'incidence-test-token', token_type: 'bearer', expires_in: 3600 });
        if (url.pathname === '/api/v1/auth/me') return reply(200, { ...audit(99), nombre: 'Ana', apellido: 'Campus', correo: 'admin@example.com', rol: { codigo: role, nombre: role }, roles: [{ codigo: role, nombre: role }] });
        const match = url.pathname.match(/^\/api\/v1\/(categorias-incidencia|prioridades|estados-incidencia)(?:\/([^/]+))?$/);
        assert.ok(match, `Solicitud inesperada: ${req.method()} ${url.pathname}`);
        assert.equal(req.headers().authorization, 'Bearer incidence-test-token');
        const [, resource, recordId] = match, values = data[resource];
        if (req.method() === 'GET') reads.push({ resource, query: Object.fromEntries(url.searchParams) });
        const body = req.postData() ? req.postDataJSON() : null;
        if (req.method() !== 'GET') writes.push({ resource, method: req.method(), body });
        if (failure && failure.resource === resource && failure.method === req.method()) {
            const error = failure; failure = null;
            return reply(error.status, { detail: error.detail || `Error de prueba ${error.status}` });
        }
        const admin = role === 'ADMINISTRADOR';
        if (!admin && !(resource === 'prioridades' && req.method() === 'GET' && ['ESTUDIANTE', 'DOCENTE'].includes(role))) return reply(403, { detail: 'Sin permisos' });
        const current = values.find((item) => item.public_id === recordId);
        if (req.method() === 'GET') {
            if (recordId) return reply(current && (admin || current.estado) ? 200 : 404, current && (admin || current.estado) ? current : { detail: 'No disponible' });
            const state = admin ? url.searchParams.get('estado') : 'true', search = (url.searchParams.get('search') || '').toLowerCase();
            const filtered = values.filter((item) => (!state || String(item.estado) === state) && `${item.codigo} ${item.nombre} ${item.descripcion || ''}`.toLowerCase().includes(search));
            if (resource === 'prioridades') filtered.sort((a, b) => a.nivel - b.nivel);
            if (resource === 'estados-incidencia') filtered.sort((a, b) => a.orden - b.orden);
            const number = Number(url.searchParams.get('page') || 1), size = Number(url.searchParams.get('page_size') || 20);
            return reply(200, { items: filtered.slice((number - 1) * size, number * size), total: filtered.length, page: number, page_size: size });
        }
        if (req.method() === 'DELETE') { assert.equal(req.postData(), null); current.estado = false; return reply(200, current); }
        assert.ok(Object.keys(body).every((key) => !['id', 'public_id'].includes(key)));
        const updated = { ...(current || audit(nextId++)), ...body };
        if (values.some((item) => item !== current && (item.codigo === updated.codigo || resource === 'prioridades' && item.nivel === updated.nivel))) return reply(409, { detail: 'Código o nivel ya registrado. Reactiva el registro existente.' });
        if (resource === 'prioridades') assert.ok(Number.isInteger(updated.nivel) && updated.nivel > 0 && updated.nivel <= 32767);
        if (resource === 'estados-incidencia') { assert.ok(Number.isInteger(updated.orden)); assert.equal(typeof updated.es_final, 'boolean'); }
        if (current) Object.assign(current, updated); else values.unshift(updated);
        return reply(current ? 200 : 201, updated);
    } catch (error) { errors.push(error.message); await route.abort(); }
});
const go = async (path, title) => { await page.goto(`${base}/${path}`); await visible(page.getByRole('heading', { name: title, exact: true })); };
const save = () => page.getByRole('button', { name: 'Guardar registro', exact: true }).click();
const saved = async (title) => { await save(); await dialog(title).waitFor({ state: 'hidden' }); await visible(page.getByText('El registro se guardó correctamente.', { exact: true })); };
const close = () => page.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
async function softDelete(singular, name) {
    await page.getByRole('button', { name: `Dar de baja ${name}`, exact: true }).click();
    const before = writes.length;
    await dialog(`Dar de baja ${singular}`).getByRole('button', { name: 'Cancelar', exact: true }).click(); assert.equal(writes.length, before);
    await page.getByRole('button', { name: `Dar de baja ${name}`, exact: true }).click();
    await dialog(`Dar de baja ${singular}`).getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await visible(page.getByText('El registro fue dado de baja.', { exact: true }));
    await page.getByRole('button', { name: `Editar ${name}`, exact: true }).click();
    await dialog(`Editar ${singular}`).getByRole('checkbox', { name: 'Registro activo', exact: true }).check();
    await saved(`Editar ${singular}`); assert.deepEqual(writes.at(-1).body, { estado: true });
}
try {
    await page.goto(`${base}/categorias-incidencia`);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' })); assert.equal(reads.length, 0);
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill('admin@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClavePrueba123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Categorías de incidencia', exact: true }));
    await page.getByRole('button', { name: 'Crear categoría', exact: true }).click();
    for (const [label, value] of [['Código', ' electrico '], ['Nombre', 'Electricidad'], ['Descripción', 'Cableado\nLuminarias']]) await dialog('Crear categoría').getByLabel(label, { exact: true }).fill(value);
    await saved('Crear categoría'); assert.equal(writes.at(-1).body.codigo, 'ELECTRICO');
    await page.getByRole('button', { name: 'Editar Electricidad', exact: true }).click();
    await dialog('Editar categoría').getByLabel('Descripción', { exact: true }).fill('');
    await saved('Editar categoría'); assert.deepEqual(writes.at(-1).body, { descripcion: null });
    await page.getByRole('button', { name: 'Ver Electricidad', exact: true }).click(); await visible(dialog('Detalle de categoría')); await close();
    await softDelete('categoría', 'Electricidad');
    pass('Categorías: CRUD, descripción multilínea, borrado con null y baja lógica');

    await go('prioridades', 'Prioridades');
    await page.getByRole('button', { name: 'Crear prioridad', exact: true }).click();
    const priority = dialog('Crear prioridad');
    await priority.getByLabel('Código', { exact: true }).fill('MEDIA');
    await priority.getByLabel('Nombre', { exact: true }).fill('Media');
    await priority.getByLabel('Nivel', { exact: true }).fill('0');
    const beforeInvalid = writes.length; await save();
    assert.equal(await priority.getByLabel('Nivel', { exact: true }).evaluate((input) => input.validity.valid), false);
    assert.equal(writes.length, beforeInvalid);
    await priority.getByLabel('Nivel', { exact: true }).fill('1');
    await save(); await visible(priority.getByRole('alert').filter({ hasText: 'nivel' }));
    await priority.getByLabel('Nivel', { exact: true }).fill('4');
    await saved('Crear prioridad'); assert.equal(writes.at(-1).body.nivel, 4);
    await page.getByRole('button', { name: 'Editar Media', exact: true }).click();
    await dialog('Editar prioridad').getByLabel('Nivel', { exact: true }).fill('5');
    failure = { resource: 'prioridades', method: 'PATCH', status: 503 };
    await save(); await visible(dialog('Editar prioridad').getByRole('alert').filter({ hasText: '503' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    await saved('Editar prioridad'); assert.deepEqual(writes.at(-1).body, { nivel: 5 });
    await page.getByRole('button', { name: 'Ver Media', exact: true }).click(); await visible(dialog('Detalle de prioridad').getByText('Nivel', { exact: true })); await close();
    await softDelete('prioridad', 'Media');
    await page.getByLabel('Estado', { exact: true }).selectOption('false');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click(); await visible(page.getByText('Antigua', { exact: true }));
    assert.equal(reads.at(-1).query.estado, 'false');
    pass('Prioridades: niveles enteros/únicos, error 503 recuperable, detalle y reactivación');

    await go('estados-incidencia', 'Estados de incidencia');
    await page.getByRole('button', { name: 'Crear estado', exact: true }).click();
    for (const [label, value] of [['Código', 'RESUELTA'], ['Nombre', 'Resuelta'], ['Orden', '0']]) await dialog('Crear estado').getByLabel(label, { exact: true }).fill(value);
    await dialog('Crear estado').getByRole('checkbox', { name: 'Estado final', exact: true }).check();
    await saved('Crear estado'); assert.equal(writes.at(-1).body.orden, 0); assert.equal(writes.at(-1).body.es_final, true);
    await page.getByRole('button', { name: 'Editar Resuelta', exact: true }).click();
    assert.equal(await dialog('Editar estado de incidencia').getByLabel('Orden', { exact: true }).inputValue(), '0');
    await dialog('Editar estado de incidencia').getByRole('checkbox', { name: 'Estado final', exact: true }).uncheck();
    await saved('Editar estado de incidencia'); assert.deepEqual(writes.at(-1).body, { es_final: false });
    await page.getByRole('button', { name: 'Ver Resuelta', exact: true }).click(); await visible(dialog('Detalle de estado de incidencia').getByText('Estado final', { exact: true })); await close();
    await softDelete('estado de incidencia', 'Resuelta');
    await shot('estados-incidencia-desktop.png');
    pass('Estados: orden cero, es_final independiente de estado activo y CRUD completo');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const [path, title] of [['categorias-incidencia', 'Categorías de incidencia'], ['prioridades', 'Prioridades'], ['estados-incidencia', 'Estados de incidencia']]) {
        await go(path, title);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }
    await page.getByRole('button', { name: 'Crear estado', exact: true }).click();
    await shot('estado-form-mobile.png'); await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 1080 });

    for (const code of ['ESTUDIANTE', 'DOCENTE', 'RESPONSABLE']) {
        role = code;
        const before = reads.length;
        for (const path of ['categorias-incidencia', 'estados-incidencia']) {
            await page.goto(`${base}/${path}`); await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores', exact: true }));
        }
        assert.equal(reads.length, before);
        assert.equal(await page.getByRole('link', { name: 'Categorías de incidencia', exact: true }).count(), 0);
        assert.equal(await page.getByRole('link', { name: 'Estados de incidencia', exact: true }).count(), 0);
        const writeCount = writes.length;
        await page.goto(`${base}/prioridades`);
        if (code === 'RESPONSABLE') {
            await visible(page.getByRole('heading', { name: 'No tienes acceso a esta sección', exact: true }));
        } else {
            await visible(page.getByRole('button', { name: 'Ver Alta', exact: true }));
            assert.equal(reads.at(-1).query.estado, 'true');
            assert.equal(await page.getByText('Antigua', { exact: true }).count(), 0);
            assert.equal(await page.getByRole('button', { name: /Crear prioridad|Editar |Dar de baja / }).count(), 0);
            assert.equal(await page.getByLabel('Estado', { exact: true }).count(), 0);
            await page.getByRole('button', { name: 'Ver Alta', exact: true }).click(); await visible(dialog('Detalle de prioridad')); await close();
            assert.equal(await page.getByRole('navigation', { name: 'Menú del dashboard' }).getByRole('link', { name: 'Prioridades', exact: true }).count(), code === 'DOCENTE' ? 1 : 0);
        }
        assert.equal(writes.length, writeCount);
    }
    pass('Categorías/estados sólo admin; estudiantes/docentes sólo consultan prioridades activas sin escrituras');
    assert.deepEqual(errors, []);
    console.log('Pruebas de catálogos de incidencias aprobadas.');
} catch (error) {
    await shot('incidencia-catalogos-error.png');
    console.error('ERRORES', errors); console.error('PANTALLA', await page.locator('main').innerText()); throw error;
} finally { await context.close(); await browser.close(); }
