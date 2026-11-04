<script>
    import ProtectedView from './ProtectedView.svelte';
    import Icon from './Icon.svelte';
    import { session } from '#lib/stores/session.js';
    import { getUserRoles } from '#lib/utils/users.js';
    let { children, allowedRoles } = $props();
    let allowed = $derived(getUserRoles($session.user).some((role) => allowedRoles.includes(role.codigo)));
</script>
<ProtectedView>
    {#if allowed}{@render children()}
    {:else}<section class="access-panel"><span class="icon-box"><Icon name="lock" size={25} /></span><h1>No tienes acceso a esta sección</h1><p>Tu cuenta no tiene uno de los roles autorizados para consultar este catálogo.</p><a class="button secondary" href="/dashboard">Volver al dashboard</a></section>{/if}
</ProtectedView>
