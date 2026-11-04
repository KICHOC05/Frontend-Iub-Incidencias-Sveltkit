import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
// API simulada: prueba registro, reintentos y consultas sin escribir en Neon.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const id = (n) => `60000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const qr = id(1), cat = id(2), priority = id(3), state = id(4);
const contextData = { qr_public_id: qr, ubicacion_public_id: id(5), edificio_public_id: id(6), ubicacion_codigo: 'LAB-201', ubicacion_nombre: 'Laboratorio de Sistemas e Información', edificio_nombre: 'Edificio de Ciencias y Tecnología', piso: '2', tipo: 'Laboratorio' };
const category = { public_id: cat, codigo: 'ELEC', nombre: 'Electricidad', descripcion: 'Iluminación y redes', estado: true };
const priorityData = { public_id: priority, codigo: 'ALTA', nombre: 'Alta', nivel: 1, estado: true };
const stateData = { public_id: state, codigo: 'ABIERTA', nombre: 'Abierta', orden: 1, es_final: false, estado: true };
let role = 'ESTUDIANTE', postFailure = '', missingState = false, noCategories = false, expired = false, listFailure = 0, detailFailure = 0;
const writes = [], reads = [], errors = [], requestMap = new Map();
const profile = () => ({ public_id: id(role === 'ESTUDIANTE' ? 7 : role === 'DOCENTE' ? 8 : 9), nombre: role === 'ADMINISTRADOR' ? 'Ana' : 'Marisol', apellido: 'Campus', correo: role.toLowerCase() + '@example.com', roles: [{ codigo: role, nombre: role }], rol: { codigo: role, nombre: role }, estado: true });
function report(publicId, title, description) {
    const user = profile();
    return { public_id: publicId, folio: 'IUB-' + publicId.replaceAll('-', '').slice(0, 26).toUpperCase(), titulo: title, descripcion: description,
        reportado_por_public_id: user.public_id, reportado_por_nombre: `${user.nombre} ${user.apellido}`, reportado_por_correo: user.correo,
        ...contextData, categoria_public_id: cat, categoria_nombre: category.nombre, prioridad_public_id: priority, prioridad_nombre: priorityData.nombre, prioridad_nivel: 1,
        estado_incidencia_public_id: state, estado_incidencia_codigo: 'ABIERTA', estado_incidencia_nombre: 'Abierta', es_final: false, estado: true,
        creado: '2026-11-03T15:00:00Z', actualizado: '2026-11-03T15:00:00Z', resuelta_en: null };
}
const records = Array.from({ length: 22 }, (_, i) => report(id(100 + i), `Reporte previo ${i + 1}`, 'Descripción anterior'));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const browserContext = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
await mockAuxiliary(browserContext);
const page = await browserContext.newPage(); page.setDefaultTimeout(15000);
page.on('pageerror', (error) => errors.push(error.message));
const visible = (locator) => locator.waitFor({ state: 'visible' });
const pass = (message) => console.log('OK: ' + message);
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
await browserContext.route(`${api}/**`, async (route) => {
    const req = route.request(), url = new URL(req.url());
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === `/api/v1/qr/${qr}/contexto`) return reply(expired ? 410 : 200, expired ? { detail: 'QR vencido' } : contextData);
        if (url.pathname === '/api/v1/auth/login') return reply(200, { access_token: 'incident-token', token_type: 'bearer', expires_in: 3600 });
        assert.equal(req.headers().authorization, 'Bearer incident-token');
        if (url.pathname === '/api/v1/auth/me') return reply(200, profile());
        if (req.method() === 'GET') reads.push({ path: url.pathname, query: Object.fromEntries(url.searchParams) });
        if (url.pathname === '/api/v1/incidencias/opciones') {
            if (missingState) return reply(503, { detail: 'Configura un estado inicial activo y no final con el codigo ABIERTA' });
            return reply(200, { categorias: noCategories ? [] : [category], prioridades: [priorityData], estado_inicial: stateData });
        }
        if (req.method() === 'POST' && url.pathname === '/api/v1/incidencias') {
            const body = req.postDataJSON(); writes.push(body);
            assert.deepEqual(Object.keys(body).sort(), ['solicitud_id', 'qr_public_id', 'categoria_public_id', 'prioridad_public_id', 'titulo', 'descripcion'].sort());
            assert.match(body.solicitud_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
            assert.equal(body.qr_public_id, qr);
            if (postFailure === '422') { postFailure = ''; return reply(422, { detail: [{ loc: ['body', 'titulo'], type: 'value_error', msg: 'Value error, Revisa el título' }] }); }
            if (postFailure === '410') { postFailure = ''; return reply(410, { detail: 'El QR vencio o su ubicacion ya no esta disponible' }); }
            const previous = requestMap.get(body.solicitud_id);
            if (previous) { assert.deepEqual(body, previous.body); return reply(200, previous.record); }
            const value = report(body.solicitud_id, body.titulo, body.descripcion);
            requestMap.set(body.solicitud_id, { body, record: value }); records.unshift(value);
            if (postFailure === 'commit503') { postFailure = ''; return reply(503, { detail: 'No fue posible confirmar la respuesta en PostgreSQL' }); }
            return reply(201, value);
        }
        if (url.pathname === '/api/v1/incidencias' && req.method() === 'GET') {
            assert.equal(role, 'ADMINISTRADOR');
            if (listFailure) { const code = listFailure; listFailure = 0; return reply(code, { detail: `Error de consulta ${code}` }); }
            const search = (url.searchParams.get('search') || '').toLowerCase();
            const filtered = records.filter((item) => `${item.folio} ${item.titulo} ${item.reportado_por_correo} ${item.ubicacion_nombre}`.toLowerCase().includes(search) &&
                ['categoria_public_id', 'prioridad_public_id', 'estado_incidencia_public_id'].every((key) => !url.searchParams.get(key) || item[key] === url.searchParams.get(key)) &&
                (!url.searchParams.get('estado') || String(item.estado) === url.searchParams.get('estado')));
            const number = Number(url.searchParams.get('page') || 1), size = Number(url.searchParams.get('page_size') || 20);
            return reply(200, { items: filtered.slice((number - 1) * size, number * size), total: filtered.length, page: number, page_size: size });
        }
        if (url.pathname.startsWith('/api/v1/incidencias/')) {
            assert.equal(role, 'ADMINISTRADOR');
            if (detailFailure) { const code = detailFailure; detailFailure = 0; return reply(code, { detail: 'La incidencia no existe' }); }
            const value = records.find((item) => item.public_id === url.pathname.split('/').at(-1));
            return reply(value ? 200 : 404, value || { detail: 'La incidencia no existe' });
        }
        const catalogs = { '/api/v1/categorias-incidencia': [category], '/api/v1/prioridades': [priorityData], '/api/v1/estados-incidencia': [stateData] };
        if (catalogs[url.pathname]) return reply(200, { items: catalogs[url.pathname], total: 1, page: 1, page_size: 100 });
        throw new Error(`Solicitud inesperada ${req.method()} ${url.pathname}`);
    } catch (error) { errors.push(error.message); await route.abort(); }
});
async function fill(title, description = 'La luz no funciona.\nSe requiere revisión del aula.') {
    await page.getByLabel('Título', { exact: true }).fill(title);
    await page.getByLabel('Descripción', { exact: true }).fill(description);
    await page.getByLabel('Categoría', { exact: true }).selectOption(cat);
    await page.getByLabel('Prioridad', { exact: true }).selectOption(priority);
}
const resetDrafts = () => page.evaluate(() => { for (const key of Object.keys(sessionStorage)) if (key.startsWith('iub.incident-draft:')) sessionStorage.removeItem(key); });
try {
    await page.goto(`${base}/reportar/${qr}`);
    await visible(page.getByRole('heading', { name: 'Bienvenido de nuevo', exact: true }));
    assert.equal(new URL(page.url()).searchParams.get('next'), `/reportar/${qr}`);
    await page.getByLabel('Correo electrónico', { exact: true }).fill('estudiante@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClavePrueba123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Registrar una incidencia', exact: true }));
    await visible(page.getByText(contextData.edificio_nombre, { exact: true }));
    assert.equal(await page.locator('input[type=file]').count(), 0);
    await fill('Luminaria estudiante');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await shot('incidencia-form-mobile.png');
    await page.setViewportSize({ width: 1440, height: 1080 });
    postFailure = 'commit503'; const count = records.length;
    await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'No fue posible confirmar' }));
    assert.equal(records.length, count + 1);
    assert.equal(await page.getByLabel('Título', { exact: true }).isDisabled(), true);
    const firstRequest = writes.at(-1);
    await page.reload();
    await page.getByRole('button', { name: 'Reintentar envío', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Incidencia registrada', exact: true }));
    assert.deepEqual(writes.at(-1), firstRequest); assert.equal(records.length, count + 1);
    const studentRecord = requestMap.get(firstRequest.solicitud_id).record;
    await visible(page.getByText(studentRecord.folio, { exact: true }));
    const postsBeforeReload = writes.length; await page.reload();
    await visible(page.getByRole('heading', { name: 'Incidencia registrada', exact: true }));
    assert.equal(writes.length, postsBeforeReload);
    pass('QR → login → ubicación prellenada; reintento y recarga recuperan el mismo folio sin duplicar');

    await page.getByRole('button', { name: 'Registrar otra incidencia aquí', exact: true }).click();
    await fill('Otro reporte'); postFailure = '422';
    await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).click();
    await visible(page.getByText('Revisa el título', { exact: true }));
    assert.equal(await page.getByLabel('Título', { exact: true }).isDisabled(), false);
    const rejected = writes.at(-1).solicitud_id;
    await fill('Título corregido'); await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Incidencia registrada', exact: true }));
    assert.notEqual(writes.at(-1).solicitud_id, rejected);
    pass('Validación 422 permite corregir el formulario y registrar una nueva solicitud válida');

    role = 'DOCENTE'; await page.goto(`${base}/reportar/${qr}`); await fill('Reporte docente');
    const beforeExpiry = records.length; postFailure = '410';
    await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'QR vencio' })); assert.equal(records.length, beforeExpiry);
    await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Incidencia registrada', exact: true }));
    pass('Docente registra con su sesión; QR no vigente no crea reportes');

    for (const code of ['ESTUDIANTE', 'DOCENTE', 'RESPONSABLE']) {
        role = code; const before = reads.length;
        for (const path of ['/incidencias', `/incidencias/${studentRecord.public_id}`]) {
            await page.goto(base + path); await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores', exact: true }));
        }
        assert.equal(reads.length, before);
        assert.equal(await page.getByRole('link', { name: 'Incidencias', exact: true }).count(), 0);
    }
    role = 'RESPONSABLE'; const optionsBefore = reads.filter((item) => item.path.endsWith('/opciones')).length;
    await page.goto(`${base}/reportar/${qr}`); await visible(page.getByRole('heading', { name: 'No tienes acceso a esta sección', exact: true }));
    assert.equal(reads.filter((item) => item.path.endsWith('/opciones')).length, optionsBefore);
    role = 'DOCENTE'; await resetDrafts(); missingState = true;
    await page.goto(`${base}/reportar/${qr}`); await visible(page.getByRole('alert').filter({ hasText: 'ABIERTA' }));
    assert.equal(await page.getByRole('button', { name: 'Registrar incidencia', exact: true }).isDisabled(), true);
    missingState = false; noCategories = true;
    await page.getByRole('button', { name: 'Reintentar opciones', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'No hay categorías activas' }));
    noCategories = false; await page.getByRole('button', { name: 'Actualizar opciones', exact: true }).click();
    await page.getByLabel('Categoría', { exact: true }).selectOption(cat);
    pass('Sin estado inicial o catálogos activos el formulario no envía; las consultas administrativas están bloqueadas a otros roles');

    role = 'ADMINISTRADOR'; await page.goto(`${base}/incidencias`);
    await visible(page.getByRole('heading', { name: 'Incidencias', exact: true }));
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await visible(page.getByText(/Página 2 de/));
    assert.equal(reads.findLast((item) => item.path === '/api/v1/incidencias').query.page, '2');
    await page.getByLabel('Buscar incidencia', { exact: true }).fill(studentRecord.folio);
    await page.getByLabel('Categoría', { exact: true }).selectOption(cat);
    await page.getByLabel('Prioridad', { exact: true }).selectOption(priority);
    await page.getByLabel('Estado de avance', { exact: true }).selectOption(state);
    await page.getByLabel('Desde', { exact: true }).fill('2026-11-01'); await page.getByLabel('Hasta', { exact: true }).fill('2026-11-03');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByRole('link', { name: `Ver incidencia ${studentRecord.folio}`, exact: true }));
    const query = reads.findLast((item) => item.path === '/api/v1/incidencias').query;
    assert.equal(query.categoria_public_id, cat); assert.equal(query.fecha_hasta, '2026-11-03');
    await shot('incidencias-admin-desktop.png');
    await page.getByRole('link', { name: `Ver incidencia ${studentRecord.folio}`, exact: true }).click();
    await visible(page.getByRole('heading', { name: studentRecord.titulo, exact: true }));
    await visible(page.getByText(studentRecord.descripcion, { exact: true }));
    await visible(page.getByText(studentRecord.reportado_por_correo, { exact: false }));
    assert.equal(await page.getByRole('button', { name: /Editar|Dar de baja/ }).count(), 0);
    await shot('incidencia-admin-detalle.png');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await page.goto(`${base}/incidencias`); await visible(page.getByRole('heading', { name: 'Incidencias', exact: true }));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await shot('incidencias-admin-mobile.png'); await page.setViewportSize({ width: 1440, height: 1080 });
    listFailure = 503; await page.reload(); await visible(page.getByRole('alert').filter({ hasText: '503' }));
    await page.getByRole('button', { name: 'Reintentar consulta', exact: true }).click();
    await visible(page.getByRole('link', { name: `Ver incidencia ${studentRecord.folio}`, exact: true }));
    detailFailure = 404; await page.goto(`${base}/incidencias/${id(999)}`); await visible(page.getByRole('alert').filter({ hasText: 'La incidencia no existe' }));
    pass('Admin: listado, paginación, filtros, detalle, móvil y recuperación de errores 503/404');
    assert.deepEqual(errors, []); console.log('Pruebas de registro y consultas de incidencias aprobadas.');
} catch (error) { await shot('incidencias-error.png'); console.error('ERRORES', errors); console.error('PANTALLA', await page.locator('main').innerText()); throw error; }
finally { await browserContext.close(); await browser.close(); }
