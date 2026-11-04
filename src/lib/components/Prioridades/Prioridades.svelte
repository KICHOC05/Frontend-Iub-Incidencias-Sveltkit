<script>
    import CatalogPanel from '../Catalogos/CatalogPanel.svelte';
    import { catalogDefinitions } from '#lib/utils/catalogs.js';
    import { session } from '#lib/stores/session.js';
    import { getUserRoles } from '#lib/utils/users.js';
    let admin = $derived(getUserRoles($session.user).some((role) => role.codigo === 'ADMINISTRADOR'));
</script>
<CatalogPanel config={catalogDefinitions.prioridades} readOnly={!admin} />
