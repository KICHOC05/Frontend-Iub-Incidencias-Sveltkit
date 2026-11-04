// Las suites de otros modulos nunca consultan el servicio auxiliar real.
export async function mockAuxiliary(context) {
    await context.route(`${process.env.AUX_API_URL || 'http://127.0.0.1:3000'}/**`, route => {
        const request = route.request();
        const headers = { 'access-control-allow-origin': request.headers().origin || '*', 'access-control-allow-methods': 'GET, PATCH, OPTIONS', 'access-control-allow-headers': 'Authorization, Content-Type, Accept' };
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ items: [], limit: 20, offset: 0, total: 0, no_leidas: 0 }) });
    });
}
