# Frontend en Render

Web Service Node 24.15.0, no Static Site. Usa el directorio que contiene este
package.json como Root Directory. Si tu repo contiene `my-app/`, selecciona
`my-app`; si este directorio es la raiz del repo, dejala vacia.

- Build: `npm ci --include=dev --no-audit --no-fund && npm run build`.
- Start: `npm start` (servidor adapter-node, no Vite).
- Health: `/`.
- `NODE_ENV=production`, `HOST=0.0.0.0`; Render asigna PORT.

Completa `.env.render.example` en Environment **antes de compilar**:

| Variable | Origen HTTPS |
| --- | --- |
| `PUBLIC_API_BASE_URL` | API principal |
| `PUBLIC_AUX_API_BASE_URL` | API auxiliar |
| `PUBLIC_PORTAL_URL` | Este frontend; tambien se imprime en los QR |

Estas URLs son origenes sin `/api/v1`, `/docs` ni rutas. Nunca agregues secretos
JWT, claves internas ni credenciales de bases al frontend. En ambas APIs configura
`CORS_ORIGINS` con el origen exacto de este frontend.

Cada cambio en `PUBLIC_*` requiere **rebuild/redeploy**. SvelteKit 3 establece
`paths.origin` desde `PUBLIC_PORTAL_URL` en el build; una variable `ORIGIN` de
SvelteKit 2 no sustituye esa configuracion. `npm start` no carga tu `.env` local.

Si importas este Blueprint desde un repo con `my-app/`, selecciona como Blueprint
Path `my-app/render.yaml` y agrega `rootDir: my-app` a su servicio. Si package.json
esta en la raiz del repo, usa render.yaml sin ese cambio. Free esta seleccionado
para pruebas; no se crea ningun servicio hasta importarlo en Render.

En Docker tambien pasa las tres URLs como `--build-arg`, incluyendo
`PUBLIC_PORTAL_URL`; cambiarlas solo al arrancar el contenedor no recompila JS.

[SvelteKit: adapter-node](https://svelte.dev/docs/kit/adapter-node)
