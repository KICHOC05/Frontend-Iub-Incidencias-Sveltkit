import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
// Pruebas de interfaz y contrato con respuestas controladas: nunca escriben en PostgreSQL.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:5173';
const apiURL = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
await mockAuxiliary(context);
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
const contractErrors = [];
page.on('pageerror', (error) => errors.push(error.message));
const visible = (locator) => locator.waitFor({ state: 'visible' });
const shot = (name) => page.screenshot({ path: fileURLToPath(new URL(name, output)), fullPage: true });
const pass = (name) => console.log(`OK: ${name}`);
const role = (codigo, nombre) => ({ codigo, nombre });
const student = role('ESTUDIANTE', 'Estudiante');
const teacher = role('DOCENTE', 'Docente');
const responsible = role('RESPONSABLE', 'Personal responsable');
const adminRole = role('ADMINISTRADOR', 'Administrador');
const catalog = [student, teacher, responsible, adminRole];
const admin = {
    public_id: '10000000-0000-4000-8000-000000000001', nombre: 'Ana', apellido: 'Prueba',
    correo: 'ana.prueba@example.edu.co', rol: adminRole, roles: [adminRole, teacher],
    estado: true, creado: '2026-10-01T12:00:00Z', actualizado: '2026-11-03T12:00:00Z'
};
let users = Array.from({ length: 21 }, (_, index) => ({
    ...admin, public_id: `10000000-0000-4000-8000-${String(index + 10).padStart(12, '0')}`,
    nombre: `Integrante ${String(index + 1).padStart(2, '0')}`, apellido: 'IUB',
    correo: `integrante${index + 1}@example.edu.co`, estado: index % 2 === 0,
    rol: index === 0 ? null : student, roles: index === 0 ? [] : index === 1 ? [student, teacher] : [student]
}));
let loginStatus = 401;
let meStatus = 200;
let listStatus = 200;
let createStatus = 409;
let databaseStatus = 200;
let createRequests = 0;
let latestList;
let patchStatus = 200;
let deleteStatus = 200;
let patchRequests = 0;
let deleteRequests = 0;
let latestPatch;

await context.route(`${apiURL}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
        'access-control-allow-origin': new URL(baseURL).origin,
        'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers': 'Authorization, Content-Type, Accept'
    };
    const reply = (status, data) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(data) });
    try {
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname === '/api/v1/auth/login') {
            const body = new URLSearchParams(request.postData());
            assert.equal(body.get('username'), admin.correo);
            assert.equal(body.get('password'), 'ClaveDePrueba123');
            assert.match(request.headers()['content-type'], /application\/x-www-form-urlencoded/);
            return reply(loginStatus, loginStatus === 200 ? { access_token: 'ui-test-token', expires_in: 3600, token_type: 'bearer' } : { detail: 'Correo o contrasena incorrectos' });
        }
        if (url.pathname.startsWith('/api/v1/')) assert.equal(request.headers().authorization, 'Bearer ui-test-token');
        if (url.pathname === '/api/v1/auth/me') return reply(meStatus, meStatus === 200 ? admin : { detail: meStatus === 503 ? 'No fue posible validar el usuario en PostgreSQL' : 'No fue posible validar las credenciales' });
        if (url.pathname.startsWith('/api/v1/users/')) {
            const id = url.pathname.split('/').at(-1);
            const index = users.findIndex((user) => user.public_id === id);
            if (request.method() === 'PATCH') {
                patchRequests++;
                latestPatch = request.postDataJSON();
                assert.ok(Object.keys(latestPatch).length);
                assert.ok(Object.keys(latestPatch).every((key) => ['nombre', 'apellido', 'correo', 'password', 'rol_codigos'].includes(key)));
                if (patchStatus !== 200) return reply(patchStatus, { detail: patchStatus === 409 ? 'El correo ya esta registrado' : patchStatus === 403 ? 'Sin permiso' : 'No fue posible modificar el usuario en PostgreSQL' });
                if (index < 0) return reply(404, { detail: 'El usuario no existe' });
                const { password, rol_codigos, ...changes } = latestPatch;
                const updated = { ...users[index], ...changes };
                if (rol_codigos) { updated.roles = catalog.filter((role) => rol_codigos.includes(role.codigo)); updated.rol = updated.roles[0] || null; }
                users[index] = updated;
                return reply(200, updated);
            }
            if (request.method() === 'DELETE') {
                deleteRequests++;
                assert.equal(request.postData(), null);
                if (deleteStatus !== 200) return reply(deleteStatus, { detail: deleteStatus === 403 ? 'Sin permiso para dar de baja' : 'No fue posible modificar el usuario en PostgreSQL' });
                if (index < 0) return reply(404, { detail: 'El usuario no existe' });
                users[index] = { ...users[index], estado: false };
                return reply(200, users[index]);
            }
        }
        if (url.pathname === '/api/v1/users' && request.method() === 'GET') {
            latestList = Object.fromEntries(url.searchParams);
            if (listStatus !== 200) return reply(listStatus, { detail: listStatus === 503 ? 'No fue posible consultar los usuarios en PostgreSQL' : 'Acceso no permitido' });
            const search = (url.searchParams.get('search') || '').toLowerCase();
            const state = url.searchParams.get('estado');
            const filtered = users.filter((user) => `${user.nombre} ${user.apellido} ${user.correo}`.toLowerCase().includes(search) && (state === null || String(user.estado) === state));
            const current = Number(url.searchParams.get('page'));
            const size = Number(url.searchParams.get('page_size'));
            return reply(200, { items: filtered.slice((current - 1) * size, current * size), total: filtered.length, page: current, page_size: size });
        }
        if (url.pathname === '/api/v1/users' && request.method() === 'POST') {
            createRequests++;
            const body = request.postDataJSON();
            assert.deepEqual(Object.keys(body).sort(), ['apellido', 'correo', 'nombre', 'password', 'rol_codigos']);
            assert.deepEqual(body.rol_codigos, ['DOCENTE', 'RESPONSABLE']);
            assert.equal(body.password, 'NuevaClave123');
            if (createStatus === 409) return reply(409, { detail: 'El correo ya esta registrado' });
            if (createStatus === 422) return reply(422, { detail: [{ loc: ['body', 'rol_codigos', 0], msg: 'El rol seleccionado no está disponible' }] });
            if (createStatus === 503) return reply(503, { detail: 'No fue posible crear el usuario en PostgreSQL' });
            if (createStatus === 403) return reply(403, { detail: 'Sin permiso para crear' });
            const { password, rol_codigos, ...fields } = body;
            const selected = catalog.filter((item) => rol_codigos.includes(item.codigo));
            const created = { ...admin, ...fields, public_id: '20000000-0000-4000-8000-000000000001', rol: selected[0], roles: selected };
            users.push(created);
            return reply(201, created);
        }
        if (url.pathname === '/health/database') return reply(databaseStatus, databaseStatus === 200 ? { status: 'ok', database: 'connected' } : { detail: 'No fue posible conectar con PostgreSQL.' });
        if (url.pathname === '/health') return reply(200, { status: 'ok', service: 'iub-incidencias-api' });
        if (url.pathname === '/') return reply(200, { mensaje: 'IUB Incidencias API está en línea' });
        throw new Error(`Ruta inesperada: ${request.method()} ${url.pathname}`);
    } catch (error) { contractErrors.push(error.message); await route.abort(); }
});

try {
    await page.goto(baseURL);
    await visible(page.getByRole('heading', { name: 'Cuidemos juntos nuestro campus.' }));
    assert.equal(await page.getByRole('link', { name: /Dashboard|Administrar usuarios|Consultar servicios/ }).count(), 0);
    await page.goto(`${baseURL}/dashboard`);
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    pass('Inicio público y dashboard protegido');

    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill(admin.correo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveDePrueba123');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'Correo o contrasena incorrectos' }));
    loginStatus = 200;
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Hola, Ana.' }));
    await visible(page.getByRole('heading', { name: 'Últimos usuarios registrados' }));
    await visible(page.getByText('Integrante 01 IUB', { exact: true }));
    await visible(page.getByText('Sin roles activos', { exact: true }));
    const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('iub.session')));
    assert.deepEqual(Object.keys(saved).sort(), ['expiresAt', 'token']);
    await shot('dashboard-desktop.png');
    pass('OAuth2, Bearer, dashboard, roles múltiples y rol nulo');

    await page.getByRole('navigation', { name: 'Menú del dashboard' }).getByRole('link', { name: 'Usuarios', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Gestión de usuarios' }));
    await visible(page.getByText('Integrante 01 IUB', { exact: true }));
    assert.equal(await page.locator('tbody tr').count(), 20);
    await shot('usuarios-desktop.png');
    await page.getByRole('button', { name: 'Siguiente' }).click();
    await visible(page.getByText('Integrante 21 IUB', { exact: true }));
    await page.getByLabel('Buscar usuario').fill('Integrante 03');
    await page.getByLabel('Estado', { exact: true }).selectOption('true');
    await page.getByLabel('Por página').selectOption('10');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByText('Integrante 03 IUB', { exact: true }));
    assert.deepEqual(latestList, { search: 'Integrante 03', estado: 'true', page_size: '10', page: '1' });
    await page.getByLabel('Buscar usuario').fill('sin-coincidencias');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'No encontramos usuarios' }));
    await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
    await visible(page.getByText('Integrante 01 IUB', { exact: true }));
    pass('Directorio, filtros, paginación y estado vacío');

    await page.getByRole('button', { name: 'Editar a Integrante 02 IUB', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Editar usuario', exact: true });
    await visible(editor);
    assert.equal(await editor.getByLabel('Nombre', { exact: true }).inputValue(), 'Integrante 02');
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await visible(editor.getByRole('alert').filter({ hasText: 'Modifica al menos un campo' }));
    assert.equal(patchRequests, 0);
    await editor.getByLabel('Nombre', { exact: true }).fill('Integrante editado');
    await editor.getByRole('checkbox', { name: /Estudiante/ }).uncheck();
    patchStatus = 409;
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await visible(editor.getByRole('alert').filter({ hasText: 'El correo ya esta registrado' }));
    patchStatus = 503;
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await visible(editor.getByRole('alert').filter({ hasText: 'No fue posible modificar el usuario' }));
    assert.equal(await editor.getByLabel('Nombre', { exact: true }).inputValue(), 'Integrante editado');
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    await shot('editar-usuario-desktop.png');
    patchStatus = 200;
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await editor.waitFor({ state: 'hidden' });
    await visible(page.getByText('Integrante editado IUB', { exact: true }));
    assert.deepEqual(latestPatch, { nombre: 'Integrante editado', rol_codigos: ['DOCENTE'] });
    assert.equal(patchRequests, 3);
    // Las cuentas sin roles se pueden editar sin asignar ni eliminar roles.
    await page.getByRole('button', { name: 'Editar a Integrante 01 IUB', exact: true }).click();
    await editor.getByLabel('Apellido', { exact: true }).fill('Actualizado');
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await editor.waitFor({ state: 'hidden' });
    await visible(page.getByText('Integrante 01 Actualizado', { exact: true }));
    assert.deepEqual(latestPatch, { apellido: 'Actualizado' });
    users[0].apellido = 'IUB';
    pass('Edición parcial, roles, contraseña omitida, errores 409/503 y cuenta sin roles');

    await page.getByRole('button', { name: 'Dar de baja a Integrante 03 IUB', exact: true }).click();
    const confirmation = page.getByRole('dialog', { name: 'Confirmar baja de usuario', exact: true });
    await visible(confirmation);
    await confirmation.getByRole('button', { name: 'Cancelar', exact: true }).click();
    assert.equal(deleteRequests, 0);
    await page.getByRole('button', { name: 'Dar de baja a Integrante 03 IUB', exact: true }).click();
    deleteStatus = 403;
    await confirmation.getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await visible(confirmation.getByRole('alert').filter({ hasText: 'no tiene permiso para dar de baja' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    deleteStatus = 200;
    await page.setViewportSize({ width: 390, height: 844 });
    const dialogSize = await confirmation.evaluate((element) => ({ width: element.getBoundingClientRect().width, viewport: innerWidth }));
    assert.ok(dialogSize.width <= dialogSize.viewport);
    assert.ok(await page.locator('tbody tr').first().evaluate((element) => element.getBoundingClientRect().height < 130), 'Los nombres no deben comprimirse a una letra por línea');
    await shot('baja-usuario-movil.png');
    await confirmation.getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await confirmation.waitFor({ state: 'hidden' });
    await visible(page.getByRole('status').filter({ hasText: 'El usuario fue dado de baja correctamente.' }));
    const changedRow = page.locator('tbody tr').filter({ hasText: 'Integrante 03 IUB' });
    await visible(changedRow.getByText('Inactivo', { exact: true }));
    assert.equal(await changedRow.getByRole('button', { name: 'Dar de baja a Integrante 03 IUB' }).isDisabled(), true);
    assert.equal(deleteRequests, 2);
    await page.getByLabel('Estado', { exact: true }).selectOption('false');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.locator('tbody tr').filter({ hasText: 'Integrante 03 IUB' }));
    await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
    await visible(page.getByText('Integrante 01 IUB', { exact: true }));
    await page.setViewportSize({ width: 1440, height: 1080 });
    pass('Confirmación y cancelación de baja, permiso 403, estado inactivo y filtro');

    await page.reload();
    await visible(page.getByText('Integrante 01 IUB', { exact: true }));
    await page.getByRole('link', { name: 'Ver mi perfil' }).click();
    await visible(page.getByRole('heading', { name: 'Mi perfil institucional' }));
    assert.equal(await page.locator('.profile-summary').getByText('Administrador', { exact: true }).count(), 1);
    assert.equal(await page.locator('.profile-summary').getByText('Docente', { exact: true }).count(), 1);
    await page.getByRole('button', { name: 'Actualizar información' }).click();
    await visible(page.getByRole('status').filter({ hasText: 'Tu información está actualizada.' }));
    await shot('perfil-desktop.png');
    pass('Restauración y perfil con todos los roles activos');

    await page.goto(`${baseURL}/usuarios/nuevo`);
    await page.getByLabel('Nombre', { exact: true }).fill('Nueva');
    await page.getByLabel('Apellido', { exact: true }).fill('Persona');
    await page.getByLabel('Correo electrónico', { exact: true }).fill('nueva.persona@example.edu.co');
    await page.getByRole('checkbox', { name: /Estudiante/ }).uncheck();
    await page.getByRole('checkbox', { name: /Docente/ }).check();
    await page.getByRole('checkbox', { name: /Personal responsable/ }).check();
    await page.getByLabel('Contraseña', { exact: true }).fill('NuevaClave123');
    await page.getByLabel('Confirmar contraseña').fill('OtraClave123');
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByText('Las contraseñas no coinciden.', { exact: true }));
    assert.equal(createRequests, 0);
    await page.getByLabel('Confirmar contraseña').fill('NuevaClave123');
    await page.getByRole('checkbox', { name: /Docente/ }).uncheck();
    await page.getByRole('checkbox', { name: /Personal responsable/ }).uncheck();
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'La cuenta necesita uno o más roles institucionales.' }));
    assert.equal(createRequests, 0);
    await page.getByRole('checkbox', { name: /Docente/ }).check();
    await page.getByRole('checkbox', { name: /Personal responsable/ }).check();
    await page.getByText('Selecciona al menos un rol.', { exact: true }).waitFor({ state: 'hidden' });
    await shot('crear-formulario-desktop.png');
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'El correo ya esta registrado' }));
    createStatus = 422;
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByText('El rol seleccionado no está disponible', { exact: true }));
    createStatus = 503;
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByRole('alert').filter({ hasText: 'No fue posible crear el usuario en PostgreSQL' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    createStatus = 201;
    await page.getByRole('button', { name: 'Crear usuario', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'La cuenta está lista' }));
    await visible(page.locator('.created-user').getByText('Docente', { exact: true }));
    await visible(page.locator('.created-user').getByText('Personal responsable', { exact: true }));
    assert.equal(createRequests, 4);
    await shot('crear-exito-desktop.png');
    pass('Creación con rol_codigos, errores 409/422/503 y éxito 201 sin escrituras reales');

    listStatus = 403;
    await page.goto(`${baseURL}/dashboard`);
    await visible(page.getByRole('heading', { name: 'Un espacio con acceso por permisos' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    listStatus = 200;
    meStatus = 503;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'No pudimos validar tu sesión' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    meStatus = 200;
    await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Hola, Ana.' }));
    pass('403 y 503 conservan el token; recuperación de la sesión sin contraseña');

    databaseStatus = 503;
    await page.goto(`${baseURL}/salud`);
    await visible(page.getByRole('heading', { name: 'Algunos servicios requieren atención' }));
    databaseStatus = 200;
    await page.getByRole('button', { name: 'Comprobar de nuevo' }).click();
    await visible(page.getByRole('heading', { name: 'Todos los servicios están disponibles' }));
    pass('Estados de servicios y recuperación');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/dashboard', '/usuarios', '/usuarios/nuevo', '/perfil', '/salud']) {
        await page.goto(`${baseURL}${path}`);
        await visible(page.locator('h1').first());
        await visible(page.getByRole('link', { name: 'Ver mi perfil' }));
        const size = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
        assert.ok(size.scroll <= size.width + 1, `Desbordamiento en ${path}: ${JSON.stringify(size)}`);
        await shot(`movil-${path.replaceAll('/', '-')}.png`);
    }
    await page.getByRole('button', { name: 'Abrir navegación' }).click();
    await visible(page.getByRole('dialog', { name: 'Navegación del dashboard' }));
    await page.getByRole('navigation', { name: 'Menú móvil' }).getByRole('link', { name: 'Usuarios', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Gestión de usuarios' }));
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await page.getByRole('button', { name: 'Abrir navegación' }).click();
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    pass('Cinco vistas móviles sin desbordamiento y sidebar accesible con teclado');

    await page.setViewportSize({ width: 1440, height: 1080 });
    meStatus = 401;
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    await page.evaluate(() => sessionStorage.setItem('iub.session', JSON.stringify({ token: 'ui-test-token', expiresAt: Date.now() - 1000 })));
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    pass('401 y tokens vencidos invalidan la sesión');

    meStatus = 503;
    await page.goto(`${baseURL}/login`);
    await page.getByLabel('Correo electrónico', { exact: true }).fill(admin.correo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveDePrueba123');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('button', { name: 'Reintentar conexión' }));
    assert.ok(await page.evaluate(() => sessionStorage.getItem('iub.session')));
    await page.getByRole('button', { name: 'Usar otra cuenta' }).click();
    await visible(page.getByRole('heading', { name: 'Bienvenido de nuevo' }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    await page.getByLabel('Correo electrónico', { exact: true }).fill(admin.correo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveDePrueba123');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('button', { name: 'Reintentar conexión' }));
    meStatus = 200;
    await page.getByRole('button', { name: 'Reintentar conexión' }).click();
    await visible(page.getByRole('heading', { name: 'Hola, Ana.' }));
    await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Bienvenido de nuevo' }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    pass('Login recuperable tras 503 y cierre de sesión');

    // Verificar la baja propia sólo en los datos simulados del navegador.
    users.push({ ...admin, roles: [...admin.roles] });
    await page.getByLabel('Correo electrónico', { exact: true }).fill(admin.correo);
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveDePrueba123');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Hola, Ana.' }));
    await page.goto(`${baseURL}/usuarios`);
    await page.getByLabel('Buscar usuario').fill(admin.correo);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByText('Ana Prueba', { exact: true }).last());
    await page.getByRole('button', { name: 'Editar a Ana Prueba', exact: true }).click();
    await editor.getByLabel('Nombre', { exact: true }).fill('Ana editada');
    await editor.getByRole('button', { name: 'Guardar cambios' }).click();
    await editor.waitFor({ state: 'hidden' });
    await visible(page.getByRole('link', { name: 'Ver mi perfil' }).getByText('Ana editada Prueba', { exact: true }));
    await page.getByRole('button', { name: 'Dar de baja a Ana editada Prueba', exact: true }).click();
    await visible(confirmation.getByText('Esta es tu propia cuenta. Al confirmar se cerrará tu sesión.', { exact: true }));
    await confirmation.getByRole('button', { name: 'Confirmar baja', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    await visible(page.getByText('Tu cuenta ha sido dada de baja.', { exact: true }));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    pass('Edición propia actualiza la sesión y baja propia cierra el acceso');

    assert.deepEqual(contractErrors, [], 'Contrato HTTP incorrecto');
    assert.deepEqual(errors, [], 'Errores JavaScript');
    console.log('Todas las pruebas de interfaz pasaron. Capturas: .svelte-kit/qa/');
} catch (error) {
    await shot('error.png');
    console.error('CONTRATOS', contractErrors);
    console.error('JAVASCRIPT', errors);
    console.error('PANTALLA', await page.locator('main').innerText());
    throw error;
} finally {
    await context.close();
    await browser.close();
}
