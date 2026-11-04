<script>
	import ProtectedView from './ProtectedView.svelte';
	import Icon from './Icon.svelte';
	import { session } from '#lib/stores/session.js';
	import { getUserRoles } from '#lib/utils/users.js';
	let { children } = $props();
	let admin = $derived(getUserRoles($session.user).some((role) => role.codigo === 'ADMINISTRADOR'));
</script>

<ProtectedView>
	{#if admin}{@render children()}
	{:else}<section class="access-panel"><span class="icon-box"><Icon name="lock" size={25} /></span><h1>Acceso exclusivo de administradores</h1><p>Esta sección requiere una cuenta con el rol ADMINISTRADOR activo.</p><a class="button secondary" href="/dashboard">Volver al dashboard</a></section>{/if}
</ProtectedView>
