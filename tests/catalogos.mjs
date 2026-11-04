import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const id = (n) => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const now = '2026-11-03T12:00:00Z';
const audit = (n) => ({ public_id: id(n), estado: true, creado: now, actualizado: now });
let buildings = [{ ...audit(1), codigo: 'ED-A', nombre: 'Edificio de Ciencias, Tecnología e Innovación' }];
let locations = [{ ...audit(2), edificio_public_id: id(1), edificio_nombre: buildings[0].nombre, codigo: 'LAB-201', nombre: 'Laboratorio de Sistemas y Tecnologías de Información Aplicadas', piso: 'Segundo piso', tipo: 'Laboratorio de informática' }];
let qrs = [{ ...audit(3), ubicacion_public_id: id(2), ubicacion_nombre: locations[0].nombre, creado_por_public_id: id(4), etiqueta: 'Acceso al laboratorio LAB-201', vence_en: null, vigente: true }];
let role = 'ADMINISTRADOR';
let qrUnavailable = false;
let nextId = 50;
let writes = [];
let reads = 0;
let publicReads = 0;
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true });
await mockAuxiliary(context);
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const visible = (locator) => locator.waitFor({ state: 'visible' });
const pass = (message) => console.log('OK: ' + message);
const screenshot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
await context.route(`${api}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = (status, value) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(value) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === '/api/v1/auth/login') {
            assert.equal(new URLSearchParams(req.postData()).get('username'), 'campus@example.com');
            return reply(200, { access_token: 'catalog-token', expires_in: 3600, token_type: 'bearer' });
        }
        if (url.pathname === '/api/v1/auth/me') return reply(200, { ...audit(4), nombre: 'Ana', apellido: 'Campus', correo: 'campus@example.com', rol: { codigo: role, nombre: role }, roles: [{ codigo: role, nombre: role }] });
        if (url.pathname === '/api/v1/incidencias/opciones') return reply(200, { categorias: [{ public_id: id(81), codigo: 'ELEC', nombre: 'Electricidad', descripcion: null }], prioridades: [{ public_id: id(82), codigo: 'ALTA', nombre: 'Alta', nivel: 1 }], estado_inicial: { public_id: id(83), codigo: 'ABIERTA', nombre: 'Abierta' } });
        if (/^\/api\/v1\/qr\/[^/]+\/contexto$/.test(url.pathname)) {
            publicReads++;
            if (url.pathname.split('/')[4] !== id(3)) return reply(404, { detail: 'El registro no existe' });
            const scanned = qrs.find((item) => item.public_id === id(3));
            const location = locations.find((item) => item.public_id === scanned.ubicacion_public_id);
            const building = buildings.find((item) => item.public_id === location.edificio_public_id);
            if (qrUnavailable || !scanned.estado || !location.estado || !building.estado) return reply(410, { detail: 'QR no disponible' });
            return reply(200, { qr_public_id: id(3), ubicacion_public_id: id(2), edificio_public_id: id(1), ubicacion_codigo: location.codigo, ubicacion_nombre: location.nombre, edificio_nombre: building.nombre, piso: location.piso, tipo: location.tipo });
        }
        const match = url.pathname.match(/^\/api\/v1\/(edificios|ubicaciones|qr-ubicacion)(?:\/([^/]+))?$/);
        if (match) {
            assert.equal(req.headers().authorization, 'Bearer catalog-token');
            if (role !== 'ADMINISTRADOR') return reply(403, { detail: 'Solo administradores' });
            const [_, resource, recordId] = match;
            const values = resource === 'edificios' ? buildings : resource === 'ubicaciones' ? locations : qrs;
            if (req.method() === 'GET') {
                reads++;
                if (recordId) { const item = values.find((x) => x.public_id === recordId); return reply(item ? 200 : 404, item || { detail: 'El registro no existe' }); }
                const state = url.searchParams.get('estado'), search = (url.searchParams.get('search') || '').toLowerCase();
                const parent = resource === 'ubicaciones' ? 'edificio_public_id' : 'ubicacion_public_id';
                const filtered = values.filter((x) => (state === null || state === '' || String(x.estado) === state) && (!url.searchParams.get(parent) || x[parent] === url.searchParams.get(parent)) && `${x.nombre || x.etiqueta} ${x.codigo || ''}`.toLowerCase().includes(search));
                const pageNo = Number(url.searchParams.get('page') || 1), size = Number(url.searchParams.get('page_size') || 20);
                return reply(200, { items: filtered.slice((pageNo - 1) * size, pageNo * size), total: filtered.length, page: pageNo, page_size: size });
            }
            const body = req.postData() ? req.postDataJSON() : null;
            writes.push({ method: req.method(), resource, body });
            assert.ok(!body || (!('creado_por_id' in body) && !('creado_por_public_id' in body)));
            if (req.method() === 'POST') {
                if (body.codigo && values.some((x) => x.codigo === body.codigo)) return reply(409, { detail: 'Ya existe un registro con ese codigo' });
                const item = { ...audit(nextId++), ...body };
                if (resource === 'ubicaciones') item.edificio_nombre = buildings.find((x) => x.public_id === body.edificio_public_id)?.nombre;
                if (resource === 'qr-ubicacion') Object.assign(item, { ubicacion_nombre: locations.find((x) => x.public_id === body.ubicacion_public_id)?.nombre, creado_por_public_id: id(4), vigente: true });
                values.unshift(item);
                return reply(201, item);
            }
            const item = values.find((x) => x.public_id === recordId);
            if (!item) return reply(404, { detail: 'El registro no existe' });
            if (req.method() === 'PATCH') { Object.assign(item, body); if (resource === 'qr-ubicacion') item.vigente = item.estado; return reply(200, item); }
            if (req.method() === 'DELETE') { assert.equal(req.postData(), null); item.estado = false; if (resource === 'qr-ubicacion') item.vigente = false; return reply(200, item); }
        }
        if (url.pathname === '/health') return reply(200, { status: 'ok' });
        if (url.pathname === '/api/v1/users') return reply(200, { items: [], total: 0, page: 1, page_size: 5 });
        throw new Error(`Solicitud inesperada: ${req.method()} ${url.pathname}`);
    } catch (error) { errors.push(error.message); await route.abort(); }
});
const dialog = (name) => page.getByRole('dialog', { name, exact: true });
const save = async () => { await page.getByRole('button', { name: 'Guardar registro', exact: true }).click(); };
try {
    await page.goto(`${base}/edificios`);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill('campus@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveCampus123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Edificios', exact: true }));
    await visible(page.getByText(buildings[0].nombre, { exact: true }).last());
    await page.getByRole('button', { name: 'Crear edificio', exact: true }).click();
    await dialog('Crear edificio').getByLabel('Código', { exact: true }).fill('ED-A');
    await dialog('Crear edificio').getByLabel('Nombre', { exact: true }).fill('Pabellón Nuevo');
    await save();
    await visible(dialog('Crear edificio').getByRole('alert').filter({ hasText: 'Ya existe' }));
    await dialog('Crear edificio').getByLabel('Código', { exact: true }).fill('ED-B');
    await save(); await dialog('Crear edificio').waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Editar Pabellón Nuevo', exact: true }).click();
    await dialog('Editar edificio').getByLabel('Nombre', { exact: true }).fill('Pabellón Actualizado');
    await save(); await dialog('Editar edificio').waitFor({ state: 'hidden' });
    assert.deepEqual(writes.at(-1).body, { nombre: 'Pabellón Actualizado' });
    await page.getByRole('button', { name: 'Ver Pabellón Actualizado', exact: true }).click();
    await visible(dialog('Detalle de edificio'));
    await dialog('Detalle de edificio').getByRole('button', { name: 'Cerrar ventana' }).click();
    await page.getByRole('button', { name: 'Dar de baja Pabellón Actualizado', exact: true }).click();
    const beforeCancel = writes.length;
    await dialog('Dar de baja edificio').getByRole('button', { name: 'Cancelar' }).click();
    assert.equal(writes.length, beforeCancel);
    await page.getByRole('button', { name: 'Dar de baja Pabellón Actualizado', exact: true }).click();
    await dialog('Dar de baja edificio').getByRole('button', { name: 'Confirmar baja' }).click();
    await visible(page.getByText('El registro fue dado de baja.', { exact: true }));
    await page.getByRole('button', { name: 'Editar Pabellón Actualizado', exact: true }).click();
    await dialog('Editar edificio').getByRole('checkbox', { name: 'Registro activo' }).check();
    await save(); await dialog('Editar edificio').waitFor({ state: 'hidden' });
    assert.deepEqual(writes.at(-1).body, { estado: true });
    pass('Edificios: crear, error 409, detalle, edición parcial, cancelar baja y reactivar');

    await page.goto(`${base}/ubicaciones`);
    await page.getByRole('button', { name: 'Crear ubicación', exact: true }).click();
    await dialog('Crear ubicación').getByLabel('Edificio', { exact: true }).selectOption(id(1));
    for (const [label, value] of [['Código','A-303'],['Nombre','Sala 303'],['Piso','3'],['Tipo de ubicación','Aula']]) await dialog('Crear ubicación').getByLabel(label, { exact: true }).fill(value);
    await save(); await dialog('Crear ubicación').waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Editar Sala 303', exact: true }).click();
    await dialog('Editar ubicación').getByLabel('Piso', { exact: true }).fill('4');
    await save(); await dialog('Editar ubicación').waitFor({ state: 'hidden' });
    assert.deepEqual(writes.at(-1).body, { piso: '4' });
    await screenshot('ubicaciones-desktop.png');
    pass('Ubicaciones: selección de edificio y edición por UUID');

    await page.goto(`${base}/qr-ubicacion`);
    await page.getByRole('button', { name: 'Crear QR', exact: true }).click();
    await dialog('Crear QR').getByLabel('Ubicación', { exact: true }).selectOption(id(2));
    await dialog('Crear QR').getByLabel('Etiqueta', { exact: true }).fill('QR nuevo');
    await save(); await dialog('Crear QR').waitFor({ state: 'hidden' });
    assert.equal(writes.at(-1).body.vence_en, null);
    await page.getByRole('button', { name: 'Editar QR nuevo', exact: true }).click();
    await dialog('Editar QR').getByLabel('Etiqueta', { exact: true }).fill('QR actualizado');
    await save(); await dialog('Editar QR').waitFor({ state: 'hidden' });
    assert.deepEqual(writes.at(-1).body, { etiqueta: 'QR actualizado' });
    await page.getByRole('button', { name: 'Dar de baja QR actualizado', exact: true }).click();
    await dialog('Dar de baja QR').getByRole('button', { name: 'Confirmar baja' }).click();
    await visible(page.getByText('El registro fue dado de baja.', { exact: true }));
    assert.equal(await page.getByRole('button', { name: 'Generar PDF QR actualizado', exact: true }).isDisabled(), true);
    await page.getByRole('button', { name: 'Generar PDF Acceso al laboratorio LAB-201', exact: true }).click();
    await visible(dialog('PDF del código QR'));
    const urlInput = dialog('PDF del código QR').getByLabel('Dirección del portal', { exact: true });
    await urlInput.fill('https://campus.iub.example');
    const expectedUrl = `https://campus.iub.example/reportar/${id(3)}`;
    const beforePdf = writes.length;
    const downloadPromise = page.waitForEvent('download');
    await dialog('PDF del código QR').getByRole('button', { name: 'Descargar PDF', exact: true }).click();
    const download = await downloadPromise;
    const pdfPath = new URL('iub-qr-ejemplo.pdf', output);
    await download.saveAs(fileURLToPath(pdfPath));
    const bytes = await readFile(pdfPath);
    assert.equal(bytes.subarray(0, 4).toString(), '%PDF');
    assert.ok(bytes.length > 5000);
    assert.equal(writes.length, beforePdf);
    await writeFile(new URL('qr-expected.json', output), JSON.stringify({ url: expectedUrl, location: locations.find((x) => x.public_id === id(2)).nombre }));
    await screenshot('qr-pdf-preview.png');
    await dialog('PDF del código QR').getByRole('button', { name: 'Cerrar', exact: true }).click();
    pass('QR: crear, editar, baja y PDF A4 sin alterar registros ni enviar tokens en la URL');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/edificios','/ubicaciones','/qr-ubicacion']) {
        await page.goto(base + path);
        await visible(page.locator('h1'));
        const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
        assert.ok(dimensions.scroll <= dimensions.width + 1, `Desbordamiento en ${path}`);
    }
    await page.getByRole('button', { name: 'Crear QR', exact: true }).click();
    const size = await dialog('Crear QR').evaluate((element) => element.getBoundingClientRect().width);
    assert.ok(size < 390);
    await page.keyboard.press('Escape');
    pass('Tres vistas móviles y formulario adaptable');

    await page.evaluate(() => sessionStorage.clear());
    role = 'ESTUDIANTE';
    await page.goto(`${base}/reportar/${id(3)}`);
    await visible(page.getByRole('heading', { name: 'Bienvenido de nuevo', exact: true }));
    assert.equal(new URL(page.url()).searchParams.get('next'), `/reportar/${id(3)}`);
    const prefilled = await page.evaluate(() => JSON.parse(sessionStorage.getItem('iub.incident-location')));
    assert.equal(prefilled.ubicacion_public_id, id(2));
    assert.equal(prefilled.edificio_public_id, id(1));
    await page.getByLabel('Correo electrónico', { exact: true }).fill('campus@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveCampus123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Registrar una incidencia', exact: true }));
    await visible(page.getByLabel('Título', { exact: true }));
    assert.ok((await page.locator('main').innerText()).includes('La carga de fotografías de evidencia está pendiente.'));
    assert.equal(await page.locator('input[type=file]').count(), 0);
    assert.ok(publicReads >= 2);
    await screenshot('qr-login-contexto-movil.png');
    const beforeDenied = reads;
    await page.goto(`${base}/edificios`);
    await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores' }));
    assert.equal(reads, beforeDenied);
    qrUnavailable = true;
    await page.goto(`${base}/reportar/${id(3)}`);
    await visible(page.getByRole('heading', { name: 'No pudimos validar el QR' }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.incident-location')), null);
    pass('Escaneo conserva ubicación, login de estudiante, retorno con prellenado y rechazo de QR inactivo');
    assert.deepEqual(errors, []);
    console.log('Todas las pruebas de catálogos, PDF y escaneo pasaron.');
} catch (error) {
    await screenshot('catalogos-error.png');
    console.error('ERRORES', errors);
    console.error(await page.locator('main').innerText());
    throw error;
} finally { await context.close(); await browser.close(); }
