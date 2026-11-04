# Componentes reutilizables del frontend

El proyecto tiene **12 componentes comunes reutilizables**, todos integrados en
las vistas. Se encuentran en `src/lib/components/common/`. El conteo no incluye
las páginas de cada CRUD ni los componentes que únicamente envuelven una vista.

Cada componente recibe propiedades para adaptar su contenido, comportamiento o
presentación. Los snippets `children` permiten incorporar contenido del padre
sin duplicar la estructura. El acceso a datos sigue en los servicios y las vistas.

| # | Componente | Propiedades principales | Reutilización real |
| --- | --- | --- | --- |
| 1 | `Icon.svelte` | `name`, `size`, atributos adicionales | Menús, botones, alertas, tarjetas, landing y formularios |
| 2 | `Alert.svelte` | `message`, `kind` | Errores y confirmaciones en usuarios, catálogos, incidencias y login |
| 3 | `Modal.svelte` | `title`, `busy`, `onClose`, `children` | Edición/baja de usuarios, formularios y detalles de catálogos, PDF de QR |
| 4 | `PageHeader.svelte` | `eyebrow`, `title`, `description`, `children` | Encabezados de usuarios, perfil, servicios, catálogos e incidencias |
| 5 | `StatCard.svelte` | `label`, `value`, `description`, `icon`, `accent` | Cuatro tarjetas del dashboard, cada una con datos e icono distintos |
| 6 | `UserRoles.svelte` | `user`, `compact` | Directorio, dashboard, perfil y formularios de usuarios |
| 7 | `ProtectedView.svelte` | `children` | Páginas autenticadas y base de los controles por rol |
| 8 | `AdminView.svelte` | `children` | CRUD administrativos y listado/detalle de incidencias |
| 9 | `RoleView.svelte` | `allowedRoles`, `children` | Consulta de prioridades y formulario de reporte desde QR |
| 10 | `Pagination.svelte` | `page`, `pageSize`, `total`, `busy`, `noun`, `showRange`, `onPageChange` | Directorio de usuarios, todos los catálogos y listado de incidencias |
| 11 | `StatusBadge.svelte` | `active`, `activeLabel`, `inactiveLabel`, `dot` | Usuarios, catálogos, vigencia de QR y listado de incidencias |
| 12 | `LoadingState.svelte` | `message`, `compact` | Validación de sesión, usuarios, catálogos, listado/detalle de incidencias y QR |

## Ejemplos de uso

```svelte
<script>
    import Pagination from '#lib/components/common/Pagination.svelte';
    import StatusBadge from '#lib/components/common/StatusBadge.svelte';
    import LoadingState from '#lib/components/common/LoadingState.svelte';

    let page = $state(1);
    let total = $state(0);
    let busy = $state(false);

    async function loadPage(nextPage) {
        // En las vistas reales se consulta el servicio correspondiente.
        page = nextPage;
    }
</script>

<Pagination {page} pageSize={20} {total} {busy} noun="incidencias" onPageChange={loadPage} />
<StatusBadge active={true} />
<StatusBadge active={false} activeLabel="Vigente" inactiveLabel="No vigente" />
<LoadingState message="Cargando incidencias…" />
```

`Pagination` calcula el número de páginas y desactiva anterior/siguiente en los
límites o durante una petición. `showRange` permite mostrar el intervalo de
registros, como en Usuarios. No consulta la API: comunica la página solicitada
al padre mediante `onPageChange`.

`StatusBadge` comparte colores y textos para estados binarios. Incluye el texto
visible de activo/inactivo; el color no es la única indicación. Puede representar
la vigencia de un QR cambiando las etiquetas, sin alterar su estructura.

`LoadingState` comparte el indicador de carga y el mensaje anunciado mediante
`role="status"`. Su variante compacta permite usarlo en la validación del QR.

## Otros componentes compartidos

Además de estos doce, `Header`, `Navbar`, `Sidebar` y `Footer` se componen en el
layout público/privado. `CatalogPanel` y `CatalogForm` reciben una configuración
para reutilizar el mismo CRUD entre roles, módulos, asignaciones, permisos,
edificios, ubicaciones, QR, categorías, prioridades y estados de incidencia.

Los controles de acceso del frontend organizan la interfaz. El backend conserva
la autorización definitiva de cada operación.

## Validación

`npm run build` comprueba la compilación Svelte. Las suites existentes
`test:ui`, `test:catalogos`, `test:permisos`, `test:incidencias-catalogos` y
`test:incidencias` ejercitan los componentes integrados con API interceptada,
sin modificar PostgreSQL.
