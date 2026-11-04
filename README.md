# Portal institucional IUB

Las notificaciones están integradas con `auxiliary_api_iub_incidencias`: campana,
bandeja en `/notificaciones`, lectura, archivo, paginación y actualización cada
30 segundos mientras la pestaña está visible. Se reutiliza el JWT y los fallos
de la auxiliar no cierran el login principal. Configura
`PUBLIC_AUX_API_BASE_URL` con su origen público y reinicia Vite/recompila.
Guía de los tres servicios: [NOTIFICACIONES.md](NOTIFICACIONES.md).
`npm run test:notificaciones` valida el flujo con las APIs interceptadas.

Frontend SvelteKit conectado a `api2026_iub`, con dashboard, autenticación JWT,
consulta de perfil y administración de usuarios. Conserva el logo institucional
original y los colores azul oscuro y amarillo.

## Estructura del proyecto

La estructura sigue la referencia de clase: recursos en `lib/assets`, componentes
reutilizables en `lib/components`, llamadas a la API en `lib/services` y páginas
SvelteKit en `routes`. Cada página importa el componente de su vista.

El frontend cuenta con **12 componentes comunes reutilizables**, además del
header, footer, sidebar, navegación y CRUD compartidos. Consulta sus propiedades
y usos en [Componentes reutilizables](docs/componentes_reutilizables.md).

```text
my-app/
├── src/
│   ├── lib/
│   │   ├── assets/logo-iub.png
│   │   ├── components/
│   │   │   ├── Header/Header.svelte
│   │   │   ├── Sidebar/Sidebar.svelte
│   │   │   ├── Footer/Footer.svelte
│   │   │   ├── Navbar/Navbar.svelte       # Navegación de las páginas públicas
│   │   │   ├── Dashboard/Dashboard.svelte
│   │   │   ├── Inicio/Inicio.svelte
│   │   │   ├── Autenticacion/Login.svelte
│   │   │   ├── Perfil/Perfil.svelte
│   │   │   ├── Usuarios/Usuarios.svelte
│   │   │   ├── Usuarios/CrearUsuario.svelte
│   │   │   ├── Usuarios/EditarUsuario.svelte
│   │   │   ├── Usuarios/BajaUsuario.svelte
│   │   │   ├── Salud/Salud.svelte
│   │   │   ├── Edificios/Edificios.svelte
│   │   │   ├── Ubicaciones/Ubicaciones.svelte
│   │   │   ├── QrUbicacion/                    # CRUD, PDF y escaneo
│   │   │   ├── Catalogos/                      # Listado y formulario compartidos
│   │   │   └── common/
│   │   │       ├── UserRoles.svelte
│   │   │       ├── StatCard.svelte
│   │   │       ├── ProtectedView.svelte
│   │   │       ├── AdminView.svelte
│   │   │       ├── RoleView.svelte
│   │   │       ├── Pagination.svelte
│   │   │       ├── StatusBadge.svelte
│   │   │       ├── LoadingState.svelte
│   │   │       ├── PageHeader.svelte
│   │   │       ├── Alert.svelte
│   │   │       ├── Icon.svelte
│   │   │       └── Modal.svelte
│   │   ├── services/
│   │   │   ├── index.js                 # Punto de entrada de los servicios
│   │   │   ├── api.js                   # Cliente HTTP y errores
│   │   │   ├── api_auth.js
│   │   │   ├── api_usuarios.js
│   │   │   ├── api_salud.js
│   │   │   ├── api_catalogos.js
│   │   │   └── qr_pdf.js
│   │   ├── stores/session.js
│   │   ├── styles/app.css
│   │   ├── styles/dashboard.css
│   │   └── utils/                       # Fechas, nombres y roles
│   ├── routes/
│   │   ├── +layout.svelte               # Header, Sidebar y Footer compartidos
│   │   ├── +page.svelte
│   │   ├── inicio/+page.svelte
│   │   ├── login/+page.svelte
│   │   ├── dashboard/+page.svelte
│   │   ├── perfil/+page.svelte
│   │   ├── usuarios/+page.svelte
│   │   ├── usuarios/nuevo/+page.svelte
│   │   ├── salud/+page.svelte
│   │   ├── edificios/+page.svelte
│   │   ├── ubicaciones/+page.svelte
│   │   ├── qr-ubicacion/+page.svelte
│   │   └── reportar/[public_id]/+page.svelte
│   ├── env.js
│   └── app.html
├── tests/browser.mjs
├── .env.example
└── package.json
```

El layout compone los componentes compartidos una sola vez. El dashboard utiliza
sidebar fijo en escritorio y un diálogo de navegación en móvil, que se cierra
al navegar, pulsar Escape o seleccionar el botón de cierre. Header y Footer
adaptan su presentación a las páginas públicas y al espacio de trabajo.

Se conserva la versión instalada: SvelteKit 3, Svelte 5 y Vite 8. La configuración
vive en `vite.config.js` y el alias de componentes y servicios es `#lib`.
`auth.js`, `users.js` y `health.js` siguen disponibles como reexportaciones de
compatibilidad; la implementación está centralizada en los archivos `api_*`.

## Ejecución local

1. Inicia el backend desde `api2026_iub`:

   ```powershell
   python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
   ```

2. En otra terminal, desde este frontend:

   ```powershell
   cd "C:\Users\chris\projects\Proyectos IUB\sveltkit_practica1\my-app"
   npm install
   npm run dev
   ```

3. Abre <http://localhost:5173> e inicia sesión con una cuenta existente. El acceso
   lleva a `/dashboard`; si se llegó desde una página protegida, vuelve a esa página.

Configura la raíz de FastAPI en `.env`, sin `/api/v1`:

```dotenv
PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Para otra instalación, copia `.env.example` a `.env`. No se utilizan credenciales
PostgreSQL ni claves JWT del servidor en el frontend. `PUBLIC_API_BASE_URL` se
incorpora al compilar: reinicia Vite al cambiarla y recompila en producción.

El `.env` del backend debe permitir los orígenes locales:

```dotenv
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Vite utiliza el puerto 5173 con `strictPort` para conservar ese origen. Reinicia
FastAPI si cambias CORS. Las peticiones salen del navegador a FastAPI, sin proxy.

## Vistas y contrato del backend

| Vista | Endpoints |
| --- | --- |
| `/`, `/inicio` | Landing de incidencias; no consulta endpoints de salud ni directorios |
| `/login` | `POST /api/v1/auth/login`, `GET /api/v1/auth/me` |
| `/dashboard` | `GET /api/v1/users?page=1&page_size=5`, `GET /health` |
| `/perfil` | `GET /api/v1/auth/me` |
| `/usuarios` | `GET /api/v1/users` con paginación, búsqueda y estado |
| Acciones del directorio | `PATCH /api/v1/users/{public_id}`, `DELETE /api/v1/users/{public_id}` |
| `/usuarios/nuevo` | `POST /api/v1/users` |
| `/salud` | `GET /`, `GET /health`, `GET /health/database` |

El dashboard muestra el total real de usuarios, las cuentas más recientes,
los roles del usuario autenticado, el estado de su cuenta y la disponibilidad
de la API. No incluye cifras de demostración ni estadísticas de incidencias.

El inicio público presenta únicamente el portal de incidencias con el logo
original de la IUB, azul y amarillo institucionales, ejemplos de reportes y el
recorrido QR → login → formulario → folio. La navegación pública enlaza al inicio,
las instrucciones y el acceso institucional. Los apartados del dashboard y el
estado técnico permanecen en el área privada; no se muestran en la landing.

El login envía `username` (correo) y `password` como formulario OAuth2. Las rutas
protegidas llevan `Authorization: Bearer <token>`. Sólo token y vencimiento se
guardan en `sessionStorage`; el perfil se vuelve a consultar con `/auth/me`.
Las contraseñas no se guardan. Un 401 o el vencimiento elimina la sesión.
Un 403 o 503 conserva el token; si el perfil no se pudo consultar, se ofrece
reintentar sin volver a introducir la contraseña. No se repiten POST automáticamente.

El perfil, el directorio, el resumen y el header aceptan `roles: [...]` y
`rol: null`. El componente `UserRoles` muestra todos los roles activos o
“Sin roles activos”; admite `rol` para respuestas antiguas sin el campo `roles`.

El formulario de creación permite seleccionar uno o más roles. Envía sólo
`rol_codigos`, nunca ambos formatos ni identificadores numéricos:

```json
{
  "correo": "persona@example.com",
  "nombre": "Ana",
  "apellido": "Pérez",
  "password": "UnaClaveDeEjemplo123!",
  "rol_codigos": ["DOCENTE", "RESPONSABLE"]
}
```

Se valida que exista al menos un rol, que la contraseña tenga entre 8 y 128
caracteres y que su confirmación coincida. Se muestran errores 409, 422, 403 y
503 sin perder el formulario. Los errores en elementos de `rol_codigos` se
asocian al grupo de selección. Las solicitudes tienen un límite de 60 segundos
para permitir la recuperación de conexiones del backend.

Los códigos del catálogo local corresponden a `06_roles_permisos_iniciales.sql`:
`ESTUDIANTE`, `DOCENTE`, `RESPONSABLE` y `ADMINISTRADOR`. La API todavía no expone
un catálogo de roles. Si se añaden otros, actualiza `api_usuarios.js`.
La autorización final siempre la decide el backend a partir de los permisos
activos: mostrar un enlace no concede acceso. Los 403 tienen un estado de acceso
restringido en el directorio y en el dashboard.

## Edición y baja desde el directorio

Cada fila del directorio ofrece **Editar** y **Dar de baja**. Ambas acciones
utilizan el UUID público de la cuenta y envían el Bearer de la sesión actual.

Editar abre un formulario con nombre, apellido, correo y roles precargados.
Sólo se envían los campos modificados mediante PATCH. La contraseña es opcional:
vacía se conserva; si se cambia, requiere confirmación y entre 8 y 128 caracteres.
Los roles sólo se reemplazan si cambias su selección. Se conservan los roles
personalizados que ya tuviera una cuenta aunque no estén en el catálogo inicial.
También pueden editarse los datos de una cuenta sin roles, sin asignarle roles
de forma implícita. Los errores 403/404/409/422/503 mantienen abierto el formulario.

Dar de baja abre una confirmación con nombre y correo. Al confirmar se envía
DELETE sin body y la API cambia `estado` a `false`, sin borrar registros. La
acción se deshabilita en cuentas inactivas. El filtro **Inactivos** permite
consultarlas. Cancelar o cerrar la ventana no realiza escrituras.
Si das de baja tu propia cuenta, se advierte del cierre de sesión y se elimina
el token local al completar la operación. La API no ofrece reactivación.

Después de guardar o dar de baja se actualiza el listado manteniendo filtros y
paginación; si la última página queda vacía, se ajusta a la última disponible.
La edición de la propia cuenta también actualiza el perfil de la sesión. La
API exige los permisos `USUARIOS/editar` y `USUARIOS/eliminar`, respectivamente.
No se repiten las escrituras automáticamente si falla la red.

Las ventanas reutilizan `common/Modal.svelte`, con diálogo nativo, foco modal,
cierre con Escape y botones bloqueados durante el envío. El perfil sigue siendo
de consulta. El registro real de incidencias se documenta más adelante.

## Validación

```powershell
npm run build
```

Con el frontend iniciado, ejecuta las pruebas de interfaz en otra terminal:

```powershell
npm run test:ui
```

Las pruebas utilizan Chrome instalado y Playwright como dependencia de desarrollo.
Todas las respuestas de API se controlan en el navegador: no hacen escrituras
ni necesitan usuarios de PostgreSQL. Comprueban OAuth2, Bearer, roles múltiples,
rol nulo, filtros, paginación, creación, edición, confirmación de baja, errores
401/403/409/422/503 y recuperación
de sesión. También recorren las páginas en móvil y comprueban el menú con teclado.
Las capturas se guardan en `.svelte-kit/qa/`, que no forma parte del código fuente.

Para otro puerto de vista previa:

```powershell
$env:BASE_URL = 'http://127.0.0.1:5175'
npm run test:ui
```

`API_URL` permite ajustar la URL que interceptan las pruebas si se compiló con
otra `PUBLIC_API_BASE_URL`. Para usar Edge en vez de Chrome, configura
`BROWSER_CHANNEL=msedge`. Para probar la integración real, inicia ambos servicios,
inicia sesión con una cuenta existente y consulta dashboard, perfil y directorio.

## Docker

El Dockerfile utiliza Node 24 y dos etapas: una instala las dependencias y compila;
la otra ejecuta el servidor de producción generado por `@sveltejs/adapter-node`.
La imagen final usa el usuario `node`, escucha en el puerto 5173 e incluye una
comprobación HTTP de la página principal. `node_modules`, las compilaciones locales
y los `.env` se excluyen mediante `.dockerignore`.

Desde la carpeta `Proyectos IUB`:

```powershell
docker build --build-arg PUBLIC_API_BASE_URL=http://127.0.0.1:8000 -t iub-frontend ./sveltkit_practica1/my-app
docker run --rm --name iub-frontend -p 127.0.0.1:5173:5173 iub-frontend
```

Abre <http://127.0.0.1:5173>. La API debe estar publicada en el puerto 8000 y permitir
ese origen en `CORS_ORIGINS`. Su Dockerfile y el comando de arranque están en el
README de `api2026_iub`.

`PUBLIC_API_BASE_URL` es una variable estática: se incorpora a los archivos del
navegador durante `docker build`. Para cambiarla, vuelve a construir la imagen con
otro `--build-arg`; pasarla únicamente con `docker run -e` no cambia la compilación.
La URL debe ser accesible desde el navegador del usuario. Para probar en este
equipo usa `127.0.0.1`; para un despliegue usa la URL pública de la API. Un nombre
interno de contenedor como `http://backend:8000` no se resuelve en el navegador.

Si los servicios locales ya están encendidos, puedes usar 18000 para la API y
15173 para el frontend, sin detener esos procesos:

```powershell
docker build --build-arg PUBLIC_API_BASE_URL=http://127.0.0.1:18000 -t iub-frontend ./sveltkit_practica1/my-app
docker run --rm --name iub-frontend -p 127.0.0.1:15173:5173 iub-frontend
```

En este caso abre <http://127.0.0.1:15173> y configura el backend con
`CORS_ORIGINS=http://localhost:15173,http://127.0.0.1:15173`, como en el ejemplo de
su README. Para terminar usa `Ctrl+C` o `docker stop iub-frontend`.

También puedes ejecutar el servidor de producción sin Docker con `npm run build`
y `npm start`; `HOST` y `PORT` configuran la escucha del servidor Node.

Referencia: [servidores Node de SvelteKit](https://svelte.dev/docs/kit/adapter-node).

## Administración del campus y PDF de QR

Nuevas vistas `/edificios`, `/ubicaciones` y `/qr-ubicacion`, con componentes en
`lib/components/Edificios`, `Ubicaciones` y `QrUbicacion`. Reutilizan
`Catalogos/CatalogPanel.svelte` y `CatalogForm.svelte`; `AdminView.svelte` oculta
su contenido a los demás roles. El backend sigue siendo quien autoriza cada
operación con ADMINISTRADOR y permisos de UBICACIONES_QR.

Cada vista incluye listado paginado, búsqueda, filtros de estado y padre,
detalle, creación, edición parcial, baja con confirmación y reactivación desde
la edición. Los selectores utilizan UUID públicos y cargan todas las páginas de
los catálogos de padres. Crear o cambiar una relación sólo ofrece padres activos;
los QR requieren ubicación y edificio activos. Los campos omitidos se conservan.
Las fechas se capturan en la hora local del navegador y se envían con zona horaria.

En **Códigos QR → PDF**, se puede descargar una hoja A4 con el logo original de
la IUB, código QR vectorial, nombre y código de ubicación, edificio, piso, tipo,
etiqueta y vencimiento. Se comprueba nuevamente la vigencia antes de descargar.
No se generan PDFs de QR inactivos o vencidos. El PDF se crea en el navegador
con jsPDF y QRCode; no se envían documentos a servicios externos ni se guardan
en PostgreSQL. Los módulos de PDF y QR se cargan cuando se necesitan.

Configura el origen publicado del frontend, o indícalo en la ventana del PDF:

```dotenv
PUBLIC_PORTAL_URL=https://portal-de-tu-institucion.example
```

El ejemplo es ilustrativo: debe sustituirse por la dirección real. Se admite un
origen HTTP(S), sin rutas, parámetros ni credenciales. Vacío utiliza el origen
actual del navegador. Si contiene localhost, se muestra una advertencia porque
un teléfono no podrá abrirlo. También la API configurada en PUBLIC_API_BASE_URL
debe ser accesible desde el teléfono y permitir ese origen mediante CORS.
Las variables públicas son estáticas: reinicia Vite y recompila para producción.

### Administración de roles y permisos

La sección **Accesos** del sidebar incluye cuatro pantallas:

| Pantalla | Ruta del frontend | Ruta de la API |
| --- | --- | --- |
| Roles | `/roles` | `/api/v1/roles` |
| Módulos | `/modulos` | `/api/v1/modulos` |
| Usuarios y roles | `/usuarios-rol` | `/api/v1/usuarios-rol` |
| Permisos por rol | `/moduloxrol` | `/api/v1/moduloxrol` |

Sólo se muestran los enlaces a cuentas con el rol activo `ADMINISTRADOR`.
`AdminView` bloquea también la entrada directa por URL y evita montar los
componentes o consultar estos catálogos para los demás usuarios. Sin sesión,
se ofrece login conservando la ruta de retorno. La autorización definitiva
permanece en el backend: administrador y permisos del módulo `USUARIOS`.

Las cuatro pantallas reutilizan `CatalogPanel` y `CatalogForm`: listado paginado,
búsqueda, estado, detalle, creación, edición parcial, baja confirmada y
reactivación desde la edición. Los selectores de usuarios, roles y módulos
consultan todas las páginas de la API; para crear o cambiar relaciones ofrecen
únicamente registros activos. Los filtros incluyen los registros inactivos.
Se envían UUID públicos y sólo los campos modificados en `PATCH`.

La matriz de permisos presenta casillas independientes para leer, crear, editar
y eliminar. Al crear, todas empiezan desmarcadas y se envían booleanos JSON.
Un 409 conserva el formulario para corregir duplicados o reactivar la relación
existente; un 422 señala los campos inválidos; un 503 conserva la sesión y
permite reintentar manualmente. No se repiten escrituras automáticamente.

Después de guardar o dar de baja en estos cuatro CRUD se vuelve a consultar
el perfil. Si la cuenta pierde el rol administrador, se retiran las pantallas
y los enlaces; un 401 cierra la sesión. Si falla la validación del perfil, se
muestra la recuperación de sesión sin mantener herramientas con roles antiguos.
Crear roles o módulos no asigna permisos automáticamente. Los códigos
`ADMINISTRADOR`, `USUARIOS` y `UBICACIONES_QR` son utilizados por la API y se
deben conservar al editar los nombres de esos registros.

Con el frontend iniciado, `npm run test:permisos` ejecuta pruebas de navegador
con API interceptada. Cubre los cuatro CRUD, errores, filtros, paginación,
selectores activos, edición parcial, reactivación, móvil y acceso denegado a
estudiante, docente y responsable, además de la revocación del propio admin.
No escribe en Neon. Se mantiene `npm run test:ui` para usuarios/dashboard y
`npm run test:catalogos` para campus/QR.

### Catálogos del script 02

La sección **Incidencias** del menú incorpora **Prioridades**,
**Categorías de incidencia** y **Estados de incidencia**. Las rutas son
`/prioridades`, `/categorias-incidencia` y `/estados-incidencia`; consumen las
rutas equivalentes bajo `/api/v1` en FastAPI.

El administrador dispone del CRUD completo: listado, búsqueda, filtro de estado,
detalle, creación, edición parcial, baja lógica con confirmación y reactivación.
Categorías y estados bloquean también el acceso directo por URL a otros roles.
Docentes pueden abrir Prioridades en modo consulta. Estudiantes pueden consultar
la misma ruta protegida, pero no tienen enlace independiente en el menú: el
consumo previsto es al crear una incidencia. Para ambos, se ocultan las acciones
de escritura y el filtro de registros inactivos. La API impone el mismo control
y exige permisos del módulo `INCIDENCIAS`.

Categorías admite descripción multilínea opcional; vaciarla envía `null`.
Prioridades envía `nivel` como número entero positivo entre 1 y 32767 y maneja
el 409 por nivel o código duplicados. Estados envía `orden` smallint, permitiendo
cero conforme al SQL, y una casilla **Estado final** distinta de **Registro activo**.
Editar `es_final` conserva el resto de los campos y la baja no cambia incidencias.

`listActivePriorities` en `api_catalogos.js` consulta prioridades activas. El
formulario usa `/api/v1/incidencias/opciones` para cargar categorías, prioridades
y estado inicial con el permiso de crear, sin habilitar CRUD administrativos.
La carga de fotografías sigue pendiente.

`npm run test:incidencias-catalogos` verifica los tres CRUD y sus restricciones
con API interceptada, sin modificar PostgreSQL. Incluye texto opcional, tipos
numéricos, duplicados, errores recuperables, baja/reactivación y pantallas móviles.

### Escaneo y prellenado antes del login

El QR contiene únicamente una URL del frontend `/reportar/{qr_public_id}`,
sin tokens JWT, contraseñas ni datos de usuarios. Esa página consulta el endpoint
público mínimo `GET /api/v1/qr/{public_id}/contexto`, que sólo devuelve los UUID
y datos descriptivos de ubicación de un QR vigente. Los endpoints CRUD siguen
protegidos. Un QR inexistente devuelve 404; uno vencido, con ubicación o edificio
inactivos, devuelve 410.

La ubicación validada se conserva como contexto de prellenado en sessionStorage
(`iub.incident-location`) y se redirige a `/login?next=/reportar/{uuid}`. Tras el
login se vuelve a consultar el contexto para confirmar su vigencia y se muestran
el formulario con los datos seleccionados. Pueden registrar estudiantes,
docentes y administradores con permiso de crear incidencias. Un QR inválido
elimina el contexto guardado y no inicia un reporte.

El formulario registra la incidencia con título, descripción, categoría y
prioridad. El backend valida de nuevo las referencias al guardar: sessionStorage
no es una autorización ni reemplaza la validación del servidor. **Pendiente:**
carga de fotografías/evidencias y almacenamiento de archivos.

### Formulario de incidencias

`Incidencias/IncidenciaForm.svelte` se muestra en `/reportar/{qr_public_id}` después
del login. Edificio, ubicación, piso y tipo proceden del QR. El usuario completa
título (máximo 160), descripción y selecciona categoría/prioridad activas.
El reportante y el estado inicial se asignan en FastAPI. La confirmación muestra
el folio, estado, ubicación, categoría y prioridad devueltos por el servidor.

Requiere categorías/prioridades activas y un estado inicial activo no final.
El backend usa `ABIERTA` por defecto, configurable con
`INCIDENCIA_ESTADO_INICIAL`. Si falta configuración, se informa en el formulario
sin permitir un nuevo envío; se pueden reintentar las opciones después de que
el admin configure el catálogo. No se crean catálogos automáticamente.

El borrador y el comprobante se conservan en sessionStorage por usuario y QR.
Cada envío nuevo lleva un UUID estable. Si falla la conexión o se recibe 503,
los campos se bloquean y **Reintentar envío** conserva exactamente el mismo
cuerpo y UUID; el backend recupera el reporte ya creado o registra la solicitud
pendiente. Recargar conserva ese intento. Un rechazo definitivo 403/404/410/422
permite corregir datos; un 401 invalida la sesión. No se repiten escrituras
automáticamente. Tras el éxito se conserva el folio y **Registrar otra incidencia
aquí** inicia un borrador nuevo de forma explícita.

### Consultas del administrador

El menú **Incidencias → Incidencias** abre `/incidencias`: listado paginado con
búsqueda por folio, título, correo o ubicación; filtros de categoría, prioridad,
avance, registro activo y rango de fechas. Se incluyen catálogos inactivos en
los filtros para consultar reportes históricos. El detalle está en
`/incidencias/{public_id}` y muestra descripción, reportante, ubicación,
prioridad, categoría, estado y fechas. Ambas rutas y su enlace son exclusivos
de `ADMINISTRADOR`, y FastAPI exige `INCIDENCIAS/leer`.

No se ofrecen acciones de edición, baja ni cambio de avance de incidencias.
Los estudiantes y docentes reciben su comprobante al registrar, sin acceder a
las consultas del administrador. Las fotografías permanecen pendientes.

`npm run test:incidencias` prueba QR → login → formulario, reportes de estudiante
y docente, borrador, reintentos tras respuesta perdida sin duplicar, rechazos,
configuración incompleta, consultas y filtros del admin, acceso denegado y móvil.
Las respuestas de la API se interceptan: no se crean reportes en PostgreSQL.

### Pruebas del módulo

Con el frontend iniciado, ejecuta `npm run test:catalogos`. Usa respuestas de API
controladas y no modifica la BD real. Cubre CRUD, acceso exclusivo del admin,
descarga PDF, vistas móviles y conservación de ubicación al iniciar sesión como
estudiante. El PDF de prueba se guarda en `.svelte-kit/qa/iub-qr-ejemplo.pdf`.
`npm run test:ui` mantiene las comprobaciones de usuarios y dashboard.

Para repetir la revisión del PDF (herramientas opcionales de QA):

```powershell
python -m pip install pypdfium2 pillow
python tests/render_pdf.py
node tests/verify-pdf-qr.mjs
```

El renderizador verifica la página y sus textos; el lector QR decodifica la imagen
renderizada y compara su contenido con la URL esperada de la prueba.

## Render

Ver [DESPLIEGUE_RENDER.md](DESPLIEGUE_RENDER.md), [render.yaml](render.yaml) y
[.env.render.example](.env.render.example). Publica como Web Service Node con
`npm run build` y `npm start`. Configura `PUBLIC_API_BASE_URL`,
`PUBLIC_AUX_API_BASE_URL` y `PUBLIC_PORTAL_URL` antes de compilar. Las dos APIs
deben permitir ese origen del frontend en CORS. Cambiar las URLs requiere rebuild.
