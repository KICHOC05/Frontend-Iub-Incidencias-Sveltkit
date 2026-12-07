import { mockAuxiliary } from './helpers/auxiliary-mock.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const api = process.env.API_URL || 'http://127.0.0.1:8000';
const output = new URL('../.svelte-kit/qa/', import.meta.url);
await mkdir(output, { recursive: true });
const id = (n) => `70000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const categoriaId = id(81);
const estadoId = id(82);
const token = 'reportes-token';
const options = {
    estados: [{ public_id: estadoId, codigo: 'ABIERTA', nombre: 'Abierta', nivel: null, edificio_nombre: null }],
    categorias: [{ public_id: categoriaId, codigo: 'ELEC', nombre: 'Electricidad', nivel: null, edificio_nombre: null }],
    prioridades: [],
    edificios: [],
    ubicaciones: []
};
const items = Array.from({ length: 25 }, (_, index) => ({
    folio: `INC-2026-${String(index + 1).padStart(4, '0')}`,
    titulo: `Incidencia ${index + 1}`,
    descripcion: 'Descripción de prueba de la incidencia',
    fecha_registro: '2026-01-15T10:30:00Z',
    categoria: 'Electricidad',
    estado: 'Abierta',
    prioridad: 'Alta',
    edificio: 'Edificio de Ciencias',
    ubicacion: 'LAB-201 - Laboratorio de sistemas',
    piso: 'Segundo piso',
    tipo: 'Laboratorio de informática',
    reportado_por: 'Ana Campus',
    reportado_por_correo: 'ana.campus@example.com',
    categoria_public_id: categoriaId,
    estado_public_id: estadoId
}));
const resumen = {
    total: items.length,
    por_estado: [{ nombre: 'Abierta', total: items.length }],
    por_categoria: [{ nombre: 'Electricidad', total: items.length }],
    por_prioridad: [{ nombre: 'Alta', total: items.length }]
};
let role = 'ADMINISTRADOR';
let listFailure = 0;
let exportFailure = 0;
let mailFailure = 0;
let emptyResult = false;
let meUnauthorized = false;
const reads = [];
const writes = [];
const errors = [];

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, acceptDownloads: true });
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
        'access-control-allow-headers': 'Authorization, Content-Type, Accept',
        'access-control-expose-headers': 'Content-Disposition, X-Total-Registros'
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
        if (url.pathname === '/api/v1/reportes/opciones') return reply(200, options);
        if (url.pathname === '/api/v1/reportes/incidencias' && req.method() === 'GET') {
            const query = Object.fromEntries(url.searchParams);
            reads.push(query);
            if (listFailure) {
                const status = listFailure;
                listFailure = 0;
                return reply(status, { detail: 'No fue posible consultar las incidencias en PostgreSQL' });
            }
            const filtrados = emptyResult ? [] : items.filter((item) =>
                (!query.categoria_public_id || item.categoria_public_id === query.categoria_public_id)
                && (!query.estado_incidencia_public_id || item.estado_public_id === query.estado_incidencia_public_id));
            const pageNo = Number(query.page || 1);
            const size = Number(query.page_size || 20);
            return reply(200, {
                items: filtrados.slice((pageNo - 1) * size, pageNo * size).map(({ categoria_public_id, estado_public_id, ...item }) => item),
                total: filtrados.length,
                page: pageNo,
                page_size: size,
                resumen
            });
        }
        const documentMatch = url.pathname.match(/^\/api\/v1\/reportes\/incidencias\/(pdf|excel)$/);
        if (documentMatch && req.method() === 'POST') {
            const body = req.postDataJSON();
            writes.push({ tipo: documentMatch[1], body });
            if (exportFailure) {
                const status = exportFailure;
                exportFailure = 0;
                return reply(status, { detail: 'El usuario no tiene permisos para esta operacion' });
            }
            const formato = documentMatch[1];
            const binaryHeaders = {
                ...headers,
                'content-type': formato === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'content-disposition': `attachment; filename="reporte_prueba.${formato === 'pdf' ? 'pdf' : 'xlsx'}"`,
                'x-total-registros': String(items.length)
            };
            const content = formato === 'pdf' ? Buffer.from('%PDF-1.4 reporte de incidencias') : Buffer.from('PK reporte de incidencias');
            return route.fulfill({ status: 200, headers: binaryHeaders, body: content });
        }
        if (url.pathname === '/api/v1/reportes/incidencias/enviar-correo' && req.method() === 'POST') {
            const body = req.postDataJSON();
            writes.push({ tipo: 'correo', body });
            if (mailFailure) {
                const status = mailFailure;
                mailFailure = 0;
                return reply(status, { detail: 'El servidor SMTP rechazo las credenciales' });
            }
            return reply(200, {
                mensaje: 'Reporte enviado correctamente',
                destinatario: body.destinatario,
                formato: body.formato,
                total_registros: items.length,
                nombre_archivo: `reporte_incidencias_20261207_153012.${body.formato === 'pdf' ? 'pdf' : 'xlsx'}`
            });
        }
        throw new Error(`Solicitud inesperada: ${req.method()} ${url.pathname}`);
    } catch (error) {
        errors.push(error.message);
        await route.abort();
    }
});

const login = async () => {
    await visible(page.getByRole('heading', { name: 'Inicia sesión para continuar' }));
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).last().click();
    await page.getByLabel('Correo electrónico', { exact: true }).fill('admin@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('ClaveAdmin123!');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'Reportes de incidencias', exact: true }));
};

try {
    await page.goto(`${base}/reportes`);
    await login();
    await visible(page.locator('.desktop-sidebar a[href="/reportes"]'));
    pass('1. ADMIN visualiza y abre Reportes');

    role = 'ESTUDIANTE';
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Acceso exclusivo de administradores' }));
    assert.equal(await page.locator('.desktop-sidebar a[href="/reportes"]').isVisible(), false);
    assert.equal(reads.length, 0);
    pass('2. Otro rol no ve el menú ni puede acceder por URL directa');
    role = 'ADMINISTRADOR';
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Reportes de incidencias', exact: true }));

    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(alerta('Selecciona la fecha inicial y la fecha final'));
    await page.locator('#reportes-fecha-inicial').fill('2026-02-01');
    await page.locator('#reportes-fecha-final').fill('2026-01-01');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(alerta('La fecha inicial no puede ser posterior a la fecha final'));
    assert.equal(reads.length, 0);
    pass('3. Validación sin fechas y con rango invertido');

    await page.locator('#reportes-fecha-inicial').fill('2026-01-01');
    await page.locator('#reportes-fecha-final').fill('2026-01-31');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByText(items[0].folio, { exact: true }));
    assert.deepEqual(reads.at(-1), {
        fecha_inicial: '2026-01-01', fecha_final: '2026-01-31', page: '1', page_size: '20'
    });
    pass('4. Consulta con fechas válidas');

    await page.locator('#reportes-categoria').selectOption(categoriaId);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByText(items[0].folio, { exact: true }));
    assert.equal(reads.at(-1).categoria_public_id, categoriaId);
    assert.equal(reads.at(-1).estado_incidencia_public_id, undefined);
    pass('5. Filtro por categoría');

    await page.locator('#reportes-estado').selectOption(estadoId);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByText(items[0].folio, { exact: true }));
    assert.equal(reads.at(-1).estado_incidencia_public_id, estadoId);
    pass('6. Filtro por estado');

    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await visible(page.getByText(items[20].folio, { exact: true }));
    assert.equal(reads.at(-1).page, '2');
    await page.locator('#reportes-page-size').selectOption('10');
    await visible(page.getByText(items[0].folio, { exact: true }));
    assert.equal(reads.at(-1).page, '1');
    assert.equal(reads.at(-1).page_size, '10');
    pass('7. Paginación y tamaño de página');

    const filtrosEsperados = {
        fecha_inicial: '2026-01-01', fecha_final: '2026-01-31',
        categoria_public_id: categoriaId, estado_incidencia_public_id: estadoId
    };
    const pdfDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar PDF', exact: true }).click();
    const pdf = await pdfDownload;
    assert.equal(pdf.suggestedFilename(), 'reporte_prueba.pdf');
    await pdf.saveAs(fileURLToPath(new URL('reportes-prueba.pdf', output)));
    assert.deepEqual(writes.find((entry) => entry.tipo === 'pdf').body, filtrosEsperados);
    await visible(alerta('Reporte PDF generado correctamente'));
    pass('8. Generación y descarga real de PDF');

    const excelDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar Excel', exact: true }).click();
    const excel = await excelDownload;
    assert.equal(excel.suggestedFilename(), 'reporte_prueba.xlsx');
    await excel.saveAs(fileURLToPath(new URL('reportes-prueba.xlsx', output)));
    assert.deepEqual(writes.find((entry) => entry.tipo === 'excel').body, filtrosEsperados);
    await visible(alerta('Reporte Excel generado correctamente'));
    pass('9. Generación y descarga real de Excel');

    await page.getByRole('button', { name: 'Enviar por correo', exact: true }).click();
    const modal = page.getByRole('dialog', { name: 'Enviar reporte por correo', exact: true });
    await visible(modal);
    assert.equal(await modal.locator('#reportes-formato').inputValue(), 'pdf');
    await modal.locator('#reportes-destinatario').fill('correo-invalido');
    await modal.getByRole('button', { name: 'Enviar reporte', exact: true }).click();
    await visible(alerta('Ingresa un correo electrónico válido'));
    await modal.locator('#reportes-destinatario').fill('destino@example.com');
    await modal.locator('#reportes-asunto').fill('Reporte de incidencias');
    await modal.locator('#reportes-mensaje').fill('Se adjunta el reporte solicitado.');
    await modal.locator('#reportes-formato').selectOption('excel');
    await modal.getByRole('button', { name: 'Enviar reporte', exact: true }).click();
    await visible(alerta('Reporte enviado correctamente'));
    const correo = writes.find((entry) => entry.tipo === 'correo').body;
    assert.deepEqual(correo.filtros, filtrosEsperados);
    assert.equal(correo.formato, 'excel');
    assert.equal(correo.destinatario, 'destino@example.com');
    await modal.getByRole('button', { name: 'Cerrar', exact: true }).click();
    pass('10. Envío de reporte por correo con filtros y formato');

    await page.evaluate((value) => sessionStorage.setItem('iub.session', JSON.stringify(value)), {
        token, expiresAt: Date.now() - 1000
    });
    await page.reload();
    await visible(alerta('Tu sesión ha vencido'));
    await page.evaluate((value) => sessionStorage.setItem('iub.session', JSON.stringify(value)), {
        token, expiresAt: Date.now() + 3600000
    });
    meUnauthorized = true;
    await page.reload();
    await visible(alerta('Tu sesión ya no es válida'));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('iub.session')), null);
    meUnauthorized = false;
    pass('11. JWT vencido y respuesta 401 gestionados por la sesión');

    await login();
    await page.locator('#reportes-fecha-inicial').fill('2026-01-01');
    await page.locator('#reportes-fecha-final').fill('2026-01-31');
    emptyResult = true;
    const consultasAntes = reads.length;
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(page.getByRole('heading', { name: 'No hay incidencias para mostrar' }));
    assert.equal(reads.length, consultasAntes + 1);
    emptyResult = false;
    listFailure = 503;
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await visible(alerta('No fue posible consultar las incidencias en PostgreSQL'));
    exportFailure = 403;
    await page.getByRole('button', { name: 'Exportar PDF', exact: true }).click();
    await visible(alerta('Tu cuenta no tiene permisos suficientes para generar reportes'));
    mailFailure = 502;
    await page.getByRole('button', { name: 'Enviar por correo', exact: true }).click();
    const modalError = page.getByRole('dialog', { name: 'Enviar reporte por correo', exact: true });
    await modalError.locator('#reportes-destinatario').fill('destino@example.com');
    await modalError.getByRole('button', { name: 'Enviar reporte', exact: true }).click();
    await visible(alerta('El servidor SMTP rechazo las credenciales'));
    await modalError.getByRole('button', { name: 'Cancelar', exact: true }).click();
    pass('12. Sin resultados, error 503, permisos insuficientes y error SMTP');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await visible(page.getByRole('heading', { name: 'Reportes de incidencias', exact: true }));
    await shot('reportes-movil.png');
    assert.deepEqual(errors, []);
    pass('Sin errores en consola y vista móvil');
    console.log('Pruebas de reportes aprobadas con API interceptada.');
} catch (error) {
    await shot('reportes-error.png').catch(() => {});
    console.error('ERRORES', errors);
    console.error('PANTALLA', await page.locator('main').innerText());
    throw error;
} finally {
    await context.close();
    await browser.close();
}
