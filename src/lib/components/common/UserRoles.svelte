<script>
	import { getUserRoles } from '#lib/utils/users.js';
	let { user = null, compact = false } = $props();
	let roles = $derived(getUserRoles(user));
</script>

<span class="user-roles" class:compact>
	{#each roles as role (role.codigo)}
		<span class="role-chip" class:admin={role.codigo === 'ADMINISTRADOR'}>{role.nombre || role.codigo}</span>
	{:else}
		<span class="no-roles">Sin roles activos</span>
	{/each}
</span>

<style>
	.user-roles { display: inline-flex; gap: 6px; flex-wrap: wrap; align-items: center; }
	.role-chip { display: inline-block; border-radius: 5px; padding: 5px 9px; font-size: 11px; font-weight: 600; color: #465675; background: #eef2f8; line-height: 1.4; }
	.role-chip.admin { color: #6f5908; background: #fff7d3; }
	.compact .role-chip { font-size: 10px; padding: 4px 7px; }
	.no-roles { color: #697386; font-size: 12px; font-weight: 400; }
</style>
