<script>
	import { onMount } from 'svelte';
	import { listUsers } from '#lib/services/index.js';
	import { formatDate, initials } from '#lib/utils/format.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import UserRoles from '../common/UserRoles.svelte';
	import Pagination from '../common/Pagination.svelte';
	import StatusBadge from '../common/StatusBadge.svelte';
	import LoadingState from '../common/LoadingState.svelte';
	import EditarUsuario from './EditarUsuario.svelte';
	import BajaUsuario from './BajaUsuario.svelte';
	import { session, clearSession } from '#lib/stores/session.js';
	let editing = $state(null);
	let deactivating = $state(null);
	let notice = $state('');
	let items = $state([]);
	let total = $state(0);
	let currentPage = $state(1);
	let pageSize = $state(20);
	let selectedPageSize = $state(20);
	let search = $state('');
	let estado = $state('');
	let busy = $state(true);
	let loaded = $state(false);
	let error = $state('');
	let forbidden = $state(false);
	let requestController;
	let sequence = 0;
	let activeFilters = { search: '', estado: '', page_size: 20 };

	onMount(() => { loadUsers(1); return () => { sequence++; requestController?.abort(); }; });

	async function loadUsers(nextPage) {
		requestController?.abort();
		requestController = new AbortController();
		const requestId = ++sequence;
		busy = true;
		error = '';
		forbidden = false;
		try {
			const result = await listUsers({ ...activeFilters, page: nextPage }, requestController.signal);
			if (requestId !== sequence) return;
			const lastPage = Math.max(1, Math.ceil(result.total / result.page_size));
			if (nextPage > lastPage) { await loadUsers(lastPage); return; }
			items = result.items;
			total = result.total;
			currentPage = result.page;
			pageSize = result.page_size;
			loaded = true;
		} catch (exception) {
			if (requestId !== sequence) return;
			error = exception.status === 403 ? 'Tu cuenta no tiene permiso para consultar usuarios. Contacta al administrador institucional.' : exception.message;
			forbidden = exception.status === 403;
			items = [];
			loaded = false;
		} finally { if (requestId === sequence) busy = false; }
	}

	function applyFilters(event) {
		event.preventDefault();
		activeFilters = { search: search.trim(), estado, page_size: selectedPageSize };
		loadUsers(1);
	}

	function clearFilters() {
		search = ''; estado = ''; selectedPageSize = 20;
		activeFilters = { search: '', estado: '', page_size: 20 };
		loadUsers(1);
	}
	function savedEdit(user) {
		editing = null;
		if ($session.user?.public_id === user.public_id) session.update((value) => ({ ...value, user }));
		notice = 'Los cambios del usuario se guardaron correctamente.';
		loadUsers(currentPage);
	}
	function savedDeactivation(user) {
		deactivating = null;
		if ($session.user?.public_id === user.public_id) { clearSession('Tu cuenta ha sido dada de baja.'); return; }
		notice = 'El usuario fue dado de baja correctamente.';
		loadUsers(currentPage);
	}
</script>

<PageHeader eyebrow="COMUNIDAD IUB" title="Gestión de usuarios" description="Consulta y administra las cuentas de nuestra comunidad institucional.">
	<a class="button primary" href="/usuarios/nuevo"><Icon name="plus" /> Crear usuario</a>
</PageHeader>
<Alert kind="success" message={notice} />

<section class="panel users-panel" aria-labelledby="users-heading">
	<div class="panel-heading"><div><h2 id="users-heading">Directorio de usuarios</h2><p>Encuentra una cuenta por nombre, apellido o correo.</p></div>{#if loaded}<span class="count-label">{total} {total === 1 ? 'usuario' : 'usuarios'}</span>{/if}</div>
	<form class="filters" onsubmit={applyFilters}>
		<div class="field search-field"><label for="user-search">Buscar usuario</label><div class="input-with-icon"><Icon name="search" size={18} /><input id="user-search" bind:value={search} maxlength="100" placeholder="Nombre, apellido o correo" /></div></div>
		<div class="field"><label for="user-state">Estado</label><select id="user-state" bind:value={estado}><option value="">Todos los estados</option><option value="true">Activos</option><option value="false">Inactivos</option></select></div>
		<div class="field page-size"><label for="page-size">Por página</label><select id="page-size" bind:value={selectedPageSize}><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option><option value={100}>100</option></select></div>
		<button class="button primary" type="submit" disabled={busy}><Icon name="search" size={17} /> Buscar</button>
		<button class="button secondary" type="button" onclick={clearFilters} disabled={busy}>Limpiar</button>
	</form>
	<div class="table-region" aria-busy={busy}>
		{#if error}
			<div class="table-feedback"><Alert message={error} />{#if !forbidden}<button class="button secondary" onclick={() => loadUsers(currentPage)}><Icon name="refresh" size={17} /> Reintentar</button>{/if}</div>
		{:else if busy}
			<LoadingState message="Cargando usuarios…" />
		{:else if items.length === 0}
			<div class="empty-state"><div class="icon-box"><Icon name="users" size={28} /></div><h3>No encontramos usuarios</h3><p>Prueba otra búsqueda o registra una nueva cuenta.</p><button class="button secondary" onclick={clearFilters}>Restablecer filtros</button></div>
		{:else}
			<div class="table-scroll"><table><caption class="sr-only">Cuentas de usuarios de IUB</caption><thead><tr><th scope="col">Usuario</th><th scope="col">Correo electrónico</th><th scope="col">Roles</th><th scope="col">Estado</th><th scope="col">Fecha de registro</th><th scope="col">Acciones</th></tr></thead><tbody>
				{#each items as user (user.public_id)}
					<tr><td><div class="user-cell"><span class="avatar">{initials(user)}</span><strong>{user.nombre} {user.apellido}</strong></div></td><td>{user.correo}</td><td><UserRoles {user} compact /></td><td><StatusBadge active={user.estado} dot /></td><td>{formatDate(user.creado)}</td><td><div class="user-row-actions"><button class="button secondary compact" aria-label={`Editar a ${user.nombre} ${user.apellido}`} onclick={() => { notice = ''; editing = user; }}><Icon name="edit" size={16} /> Editar</button><button class="button danger-outline compact" disabled={!user.estado} aria-label={`Dar de baja a ${user.nombre} ${user.apellido}`} onclick={() => { notice = ''; deactivating = user; }}><Icon name="userOff" size={16} /> Dar de baja</button></div></td></tr>
				{/each}
			</tbody></table></div>
		{/if}
	</div>
	{#if loaded && !error}
		<Pagination page={currentPage} {pageSize} {total} {busy} noun="usuarios" showRange onPageChange={loadUsers} />
	{/if}
</section>
<p class="below-panel-note"><Icon name="lock" size={16} /> Las acciones disponibles dependen de los permisos de tus roles activos.</p>
{#if editing}<EditarUsuario user={editing} onClose={() => editing = null} onSaved={savedEdit} />{/if}
{#if deactivating}<BajaUsuario user={deactivating} ownAccount={$session.user?.public_id === deactivating.public_id} onClose={() => deactivating = null} onSaved={savedDeactivation} />{/if}
