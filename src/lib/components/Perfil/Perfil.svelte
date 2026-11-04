<script>
	import { get } from 'svelte/store';
	import { session } from '#lib/stores/session.js';
	import { getProfile } from '#lib/services/index.js';
	import UserRoles from '../common/UserRoles.svelte';
	import { formatDate, initials } from '#lib/utils/format.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Icon from '../common/Icon.svelte';
	import Alert from '../common/Alert.svelte';
	let busy = $state(false);
	let error = $state('');
	let updated = $state(false);
	async function refresh() {
		busy = true; error = ''; updated = false;
		const token = get(session).token;
		try {
			const user = await getProfile();
			if (get(session).token === token) { session.update((value) => ({ ...value, user })); updated = true; }
		} catch (exception) { error = exception.message; } finally { busy = false; }
	}
</script>

<PageHeader eyebrow="MI CUENTA" title="Mi perfil institucional" description="Tu información y los datos de tu cuenta en la comunidad IUB."><button class="button secondary" onclick={refresh} disabled={busy}><Icon name="refresh" size={18} /> {busy ? 'Consultando…' : 'Actualizar información'}</button></PageHeader>
<Alert message={error} /><Alert kind="success" message={updated ? 'Tu información está actualizada.' : ''} />
{#if $session.user}
	{@const user = $session.user}
	<div class="profile-layout">
		<section class="panel profile-summary"><div class="profile-cover"></div><span class="avatar profile-avatar">{initials(user)}</span><h2>{user.nombre} {user.apellido}</h2><p>{user.correo}</p><UserRoles {user} /><div class="profile-status"><span class="badge" class:success={user.estado} class:neutral={!user.estado}><span></span>{user.estado ? 'Cuenta activa' : 'Cuenta inactiva'}</span></div></section>
		<section class="panel profile-details"><div class="panel-heading"><div><h2>Información de la cuenta</h2><p>Datos registrados en el sistema institucional.</p></div><Icon name="user" size={24} /></div><dl class="detail-grid"><div><dt>Nombre</dt><dd>{user.nombre}</dd></div><div><dt>Apellido</dt><dd>{user.apellido}</dd></div><div class="span-two"><dt>Correo electrónico</dt><dd>{user.correo}</dd></div><div><dt>Roles institucionales</dt><dd><UserRoles {user} /></dd></div><div><dt>Estado</dt><dd>{user.estado ? 'Activo' : 'Inactivo'}</dd></div><div><dt>Fecha de registro</dt><dd>{formatDate(user.creado)}</dd></div><div><dt>Última actualización</dt><dd>{formatDate(user.actualizado)}</dd></div><div class="span-two"><dt>Identificador de usuario</dt><dd class="public-id">{user.public_id}</dd></div></dl></section>
	</div>
{/if}
