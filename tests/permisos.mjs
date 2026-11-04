import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
// API interceptada: estas pruebas no leen ni escriben en PostgreSQL.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const id = (n) => `40000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const audit = (n) => ({ public_id: id(n), estado: true, creado: '2026-11-03T12:00:00Z', actualizado: '2026-11-03T12:00:00Z' });
const users = [{ ...audit(1), nombre: 'Ana', apellido: 'Admin', correo: 'admin@example.com' },
    { ...audit(2), nombre: 'Marisol', apellido: 'González', correo: 'marisol@example.com' },
    { ...audit(3), nombre: 'Cuenta', apellido: 'Inactiva', correo: 'inactivo@example.com', estado: false }];
const data = {
    roles: [{ ...audit(10), codigo: 'ADMINISTRADOR', nombre: 'Administrador' },
        ...Array.from({ length: 100 }, (_, i) => ({ ...audit(100 + i), codigo: `ROL_${i}`, nombre: `Rol ${i}` })),
        { ...audit(11), codigo: 'INACTIVO', nombre: 'Rol inactivo', estado: false }],
    modulos: [{ ...audit(20), codigo: 'USUARIOS', nombre: 'Usuarios' }, { ...audit(21), codigo: 'INACTIVO', nombre: 'Módulo inactivo', estado: false }],
    'usuarios-rol': [{ ...audit(30), usuario_public_id: id(1), usuario_correo: users[0].correo, rol_public_id: id(10), rol_codigo: 'ADMINISTRADOR', rol_nombre: 'Administrador' }],
    moduloxrol: [{ ...audit(40), rol_public_id: id(10), rol_codigo: 'ADMINISTRADOR', rol_nombre: 'Administrador', modulo_public_id: id(20), modulo_codigo: 'USUARIOS', modulo_nombre: 'Usuarios', puede_leer: true, puede_crear: true, puede_editar: true, puede_eliminar: true }]
};
let role = 'ADMINISTRADOR', nextId = 500, failure = null, revoked = false;
const writes = [], reads = [], errors = [];
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
await mockAuxiliary(context);
const page = await context.newPage();
page.setDefaultTimeout(15000);
page.on('pageerror', (error) => errors.push(error.message));
const visible = (locator) => locator.waitFor({ state: 'visible' });
const dialog = (title) => page.getByRole('dialog', { name: title, exact: true });
const save = () => page.getByRole('button', { name: 'Guardar registro', exact: true }).click();
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: false });
const pass = (message) => console.log('OK: ' + message);
await context.route(`${api}/**`, async (route) => {
    const req = route.request(), url = new URL(req.url());
    const headers = { 'access-control-allow-origin': new URL(base).origin, 'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
    const reply = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    try {
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === '/api/v1/auth/login') return reply(200, { access_token: 'access-test-token', token_type: 'bearer', expires_in: 3600 });
        if (url.pathname === '/api/v1/auth/me') return reply(200, { ...users[0], rol: { codigo: role, nombre: role }, roles: [{ codigo: role, nombre: role }] });
        const match = url.pathname.match(/^\/api\/v1\/(roles|modulos|usuarios-rol|moduloxrol|users)(?:\/([^/]+))?$/);
        assert.ok(match, `Solicitud inesperada ${url.pathname}`);
        assert.equal(req.headers().authorization, 'Bearer access-test-token');
        const [, resource, recordId] = match;
        const values = resource === 'users' ? users : data[resource];
        if (req.method() === 'GET') reads.push({ resource, query: Object.fromEntries(url.searchParams) });
        const body = req.postData() ? req.postDataJSON() : null;
        if (req.method() !== 'GET') writes.push({ resource, method: req.method(), body });
        if (failure && failure.method === req.method() && failure.resource === resource) {
            const error = failure; failure = null;
            return reply(error.status, { detail: error.detail || `Error de prueba ${error.status}` });
        }
        if (role !== 'ADMINISTRADOR') return reply(403, { detail: 'Solo administradores' });
        if (req.method() === 'GET') {
            if (recordId) {
                const item = values.find((item) => item.public_id === recordId);
                return reply(item ? 200 : 404, item || { detail: 'No existe' });
            }
            const search = (url.searchParams.get('search') || '').toLowerCase(), state = url.searchParams.get('estado');
            const selected = values.filter((item) => (state === null || String(item.estado) === state) &&
                Object.entries(item).some(([key, value]) => key !== 'public_id' && String(value).toLowerCase().includes(search)) &&
                ['usuario_public_id', 'rol_public_id', 'modulo_public_id'].every((key) => !url.searchParams.get(key) || item[key] === url.searchParams.get(key)));
            const number = Number(url.searchParams.get('page') || 1), size = Number(url.searchParams.get('page_size') || 20);
            return reply(200, { items: selected.slice((number - 1) * size, number * size), total: selected.length, page: number, page_size: size });
        }
        assert.ok(!body || Object.keys(body).every((key) => !['id', 'usuario_id', 'rol_id', 'modulo_id'].includes(key)));
        const current = values.find((item) => item.public_id === recordId);
        const duplicate = (candidate) => values.some((item) => item !== current && (candidate.codigo ? candidate.codigo === item.codigo : resource === 'usuarios-rol'
            ? candidate.usuario_public_id === item.usuario_public_id && candidate.rol_public_id === item.rol_public_id
            : candidate.rol_public_id === item.rol_public_id && candidate.modulo_public_id === item.modulo_public_id));
        if (req.method() === 'DELETE') {
            assert.equal(req.postData(), null); assert.ok(current);
            current.estado = false;
            if (revoked) role = 'DOCENTE';
            return reply(200, current);
        }
        const updated = { ...(current || audit(nextId++)), ...body };
        if (duplicate(updated)) return reply(409, { detail: 'Ya existe ese código o relación. Reactiva el registro existente.' });
        if ('rol_public_id' in updated) {
            const linked = data.roles.find((item) => item.public_id === updated.rol_public_id);
            Object.assign(updated, { rol_nombre: linked.nombre, rol_codigo: linked.codigo });
        }
        if ('usuario_public_id' in updated) updated.usuario_correo = users.find((item) => item.public_id === updated.usuario_public_id).correo;
        if ('modulo_public_id' in updated) {
            const linked = data.modulos.find((item) => item.public_id === updated.modulo_public_id);
            Object.assign(updated, { modulo_nombre: linked.nombre, modulo_codigo: linked.codigo });
        }
        if (current) Object.assign(current, updated); else values.unshift(updated);
        return reply(current ? 200 : 201, updated);
    } catch (error) { errors.push(error.message); await route.abort(); }
});
const go = async (path, title) => { await page.goto(`${base}/${path}`); await visible(page.getByRole('heading', { name: title, exact: true })); await page.locator('.catalog-panel .empty-state').waitFor({ state: 'hidden' }); };
const closeDetail = () => page.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
const saved = async (name) => { await save(); await dialog(name).waitFor({ state: 'hidden' }); await visible(page.getByText('El registro se guardó correctamente.', { exact: true })); };
async function login() {
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill('admin@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClavePrueba123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
}
async function deactivateAndReactivate(singular, title) {
    await page.getByRole('button', { name: `Dar de baja ${title}`, exact: true }).click();
    const before = writes.length;
    await dialog(`Dar de baja ${singular}`).getByRole('button', { name: 'Cancelar', exact: true }).click();
    assert.equal(writes.length, before);
    await page.getByRole('button', { name: `Dar de baja ${title}`, exact: true }).click();
    await dialog(`Dar de baja ${singular}`).getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await visible(page.getByText('El registro fue dado de baja.', { exact: true }));
    await page.getByRole('button', { name: `Editar ${title}`, exact: true }).click();
    await dialog(`Editar ${singular}`).getByRole('checkbox', { name: 'Registro activo', exact: true }).check();
    await saved(`Editar ${singular}`);
    assert.deepEqual(writes.at(-1).body, { estado: true });
}
try {
    await page.goto(`${base}/roles`);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    assert.equal(reads.length, 0);
    await login();
    await visible(page.getByRole('heading', { name: 'Roles', exact: true }));
    await visible(page.getByRole('button', { name: 'Ver Administrador', exact: true }));
    for (const title of ['Roles', 'Módulos', 'Usuarios y roles', 'Permisos por rol']) assert.equal(await page.getByRole('navigation', { name: 'Menú del dashboard' }).getByRole('link', { name: title, exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await visible(page.getByText(/Página 2 de/));
    assert.equal(reads.at(-1).query.page, '2');
    await page.getByRole('button', { name: 'Crear rol', exact: true }).click();
    await dialog('Crear rol').getByLabel('Código', { exact: true }).fill('ADMINISTRADOR');
    await dialog('Crear rol').getByLabel('Nombre', { exact: true }).fill('Técnico');
    await save(); await visible(dialog('Crear rol').getByRole('alert').filter({ hasText: 'Ya existe' }));
    await dialog('Crear rol').getByLabel('Código', { exact: true }).fill(' tecnico ');
    failure = { resource: 'roles', method: 'POST', status: 422, detail: [{ loc: ['body', 'nombre'], type: 'string_too_short', msg: 'Nombre inválido', ctx: { min_length: 1 } }] };
    await save(); await visible(dialog('Crear rol').getByText('Debe tener al menos 1 caracteres.', { exact: true }));
    await saved('Crear rol');
    assert.equal(writes.at(-1).body.codigo, 'TECNICO');
    const tecnico = data.roles.find((item) => item.codigo === 'TECNICO');
    await page.getByLabel('Buscar', { exact: true }).fill('TECNICO');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await page.getByRole('button', { name: 'Editar Técnico', exact: true }).click();
    await dialog('Editar rol').getByLabel('Nombre', { exact: true }).fill('Técnico de campus');
    failure = { resource: 'roles', method: 'PATCH', status: 503 };
    await save(); await visible(dialog('Editar rol').getByRole('alert').filter({ hasText: '503' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    await saved('Editar rol');
    assert.deepEqual(writes.at(-1).body, { nombre: 'Técnico de campus' });
    await page.getByRole('button', { name: 'Ver Técnico de campus', exact: true }).click();
    await visible(dialog('Detalle de rol').getByText('TECNICO', { exact: true })); await closeDetail();
    await deactivateAndReactivate('rol', 'Técnico de campus');
    pass('Roles: login con retorno, paginación, crear, 409/422/503, editar, detalle, baja y reactivación');

    await go('modulos', 'Módulos');
    await page.getByRole('button', { name: 'Crear módulo', exact: true }).click();
    await dialog('Crear módulo').getByLabel('Código', { exact: true }).fill('SOPORTE');
    await dialog('Crear módulo').getByLabel('Nombre', { exact: true }).fill('Soporte');
    await saved('Crear módulo');
    const soporte = data.modulos.find((item) => item.codigo === 'SOPORTE');
    await page.getByRole('button', { name: 'Editar Soporte', exact: true }).click();
    await dialog('Editar módulo').getByLabel('Nombre', { exact: true }).fill('Soporte técnico');
    await saved('Editar módulo'); assert.deepEqual(writes.at(-1).body, { nombre: 'Soporte técnico' });
    await page.getByRole('button', { name: 'Ver Soporte técnico', exact: true }).click();
    await visible(dialog('Detalle de módulo')); await closeDetail();
    await deactivateAndReactivate('módulo', 'Soporte técnico');
    pass('Módulos: CRUD completo y baja lógica confirmada');

    await go('usuarios-rol', 'Usuarios y roles');
    await page.getByRole('button', { name: 'Asignar rol', exact: true }).click();
    const assignment = dialog('Asignar rol');
    await visible(assignment);
    assert.equal(await assignment.getByLabel('Usuario', { exact: true }).locator(`option[value="${id(3)}"]`).count(), 0);
    assert.equal(await assignment.getByLabel('Rol', { exact: true }).locator(`option[value="${id(11)}"]`).count(), 0);
    assert.equal(await assignment.getByLabel('Rol', { exact: true }).locator(`option[value="${id(199)}"]`).count(), 1);
    assert.ok(reads.some((read) => read.resource === 'roles' && read.query.page === '2' && read.query.page_size === '100'));
    await assignment.getByLabel('Usuario', { exact: true }).selectOption(id(1));
    await assignment.getByLabel('Rol', { exact: true }).selectOption(id(10));
    await save(); await visible(assignment.getByRole('alert').filter({ hasText: 'Ya existe' }));
    await assignment.getByLabel('Usuario', { exact: true }).selectOption(id(2));
    await assignment.getByLabel('Rol', { exact: true }).selectOption(tecnico.public_id);
    await saved('Asignar rol');
    assert.deepEqual(writes.at(-1).body, { usuario_public_id: id(2), rol_public_id: tecnico.public_id });
    await page.getByLabel('Usuario', { exact: true }).selectOption(id(2));
    await page.getByLabel('Rol', { exact: true }).selectOption(tecnico.public_id);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByRole('button', { name: 'Ver marisol@example.com', exact: true }));
    assert.equal(reads.findLast((read) => read.resource === 'usuarios-rol').query.usuario_public_id, id(2));
    await page.getByRole('button', { name: 'Ver marisol@example.com', exact: true }).click();
    await visible(dialog('Detalle de asignación').getByText('Técnico de campus', { exact: true })); await closeDetail();
    await page.getByRole('button', { name: 'Editar marisol@example.com', exact: true }).click();
    await dialog('Editar asignación').getByLabel('Rol', { exact: true }).selectOption(id(199));
    await saved('Editar asignación'); assert.deepEqual(writes.at(-1).body, { rol_public_id: id(199) });
    await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
    await deactivateAndReactivate('asignación', 'marisol@example.com');
    pass('Usuarios y roles: UUID reales, selectores activos, todas las páginas, filtros y reactivación sin duplicados');

    await go('moduloxrol', 'Permisos por rol');
    await page.getByRole('button', { name: 'Configurar permisos', exact: true }).click();
    const permission = dialog('Configurar permisos');
    await permission.getByLabel('Rol', { exact: true }).selectOption(tecnico.public_id);
    await permission.getByLabel('Módulo', { exact: true }).selectOption(soporte.public_id);
    for (const label of ['Leer', 'Crear', 'Editar', 'Eliminar']) assert.equal(await permission.getByRole('checkbox', { name: label, exact: true }).isChecked(), false);
    await permission.getByRole('checkbox', { name: 'Leer', exact: true }).check();
    await permission.getByRole('checkbox', { name: 'Crear', exact: true }).check();
    await saved('Configurar permisos');
    assert.deepEqual(writes.at(-1).body, { rol_public_id: tecnico.public_id, modulo_public_id: soporte.public_id, puede_leer: true, puede_crear: true, puede_editar: false, puede_eliminar: false });
    await page.getByRole('button', { name: 'Editar Técnico de campus', exact: true }).click();
    await dialog('Editar permiso por rol').getByRole('checkbox', { name: 'Editar', exact: true }).check();
    await saved('Editar permiso por rol'); assert.deepEqual(writes.at(-1).body, { puede_editar: true });
    await page.getByRole('button', { name: 'Ver Técnico de campus', exact: true }).click();
    await visible(dialog('Detalle de permiso por rol').getByText('Soporte técnico', { exact: true })); await closeDetail();
    await deactivateAndReactivate('permiso por rol', 'Técnico de campus');
    await shot('permisos-desktop.png');
    pass('Matriz de permisos: cuatro booleanos independientes, edición parcial, detalle y baja lógica');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const [path, title] of [['roles', 'Roles'], ['modulos', 'Módulos'], ['usuarios-rol', 'Usuarios y roles'], ['moduloxrol', 'Permisos por rol']]) {
        await go(path, title);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }
    await page.getByRole('button', { name: 'Configurar permisos', exact: true }).click();
    assert.ok(await permission.evaluate((element) => element.getBoundingClientRect().width < 390));
    await shot('permisos-form-mobile.png');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Abrir navegación', exact: true }).click();
    await visible(page.getByRole('navigation', { name: 'Menú móvil' }).getByRole('link', { name: 'Permisos por rol', exact: true }));
    await page.getByRole('button', { name: 'Cerrar navegación', exact: true }).click();
    await page.setViewportSize({ width: 1440, height: 1050 });
    pass('Cuatro pantallas, formulario y menú adaptables a móvil');

    for (const code of ['ESTUDIANTE', 'DOCENTE', 'RESPONSABLE']) {
        role = code;
        const count = reads.length;
        for (const path of ['roles', 'modulos', 'usuarios-rol', 'moduloxrol']) {
            await page.goto(`${base}/${path}`);
            await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores', exact: true }));
        }
        assert.equal(reads.length, count, 'Un usuario no admin no debe montar ni consultar los CRUD');
        for (const title of ['Roles', 'Módulos', 'Usuarios y roles', 'Permisos por rol']) assert.equal(await page.getByRole('link', { name: title, exact: true }).count(), 0);
    }
    pass('Estudiante, docente y responsable: enlaces ocultos, rutas bloqueadas y cero solicitudes CRUD');

    role = 'ADMINISTRADOR';
    failure = { resource: 'roles', method: 'GET', status: 403 };
    await page.goto(`${base}/roles`);
    await visible(page.getByText('Tu cuenta no tiene los permisos administrativos necesarios.', { exact: true }));
    await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
    await visible(page.getByRole('button', { name: 'Ver Administrador', exact: true }));
    await go('usuarios-rol', 'Usuarios y roles');
    revoked = true;
    await page.getByRole('button', { name: 'Dar de baja admin@example.com', exact: true }).click();
    await dialog('Dar de baja asignación').getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores', exact: true }));
    assert.equal(await page.getByRole('link', { name: 'Roles', exact: true }).count(), 0);
    pass('403 del backend y actualización de sesión al perder el rol administrador');

    role = 'ADMINISTRADOR';
    failure = { resource: 'roles', method: 'GET', status: 401 };
    await page.goto(`${base}/roles`);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar', exact: true }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    assert.deepEqual(errors, []);
    pass('401 cierra la sesión; todas las pruebas de permisos pasaron');
} catch (error) {
    await shot('permisos-error.png').catch(() => {});
    console.error('ERRORES', errors);
    console.error('PANTALLA', await page.locator('main').innerText());
    throw error;
} finally { await context.close(); await browser.close(); }
