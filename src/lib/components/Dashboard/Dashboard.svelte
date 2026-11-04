<script>
	import { onMount } from 'svelte';
	import { session } from '#lib/stores/session.js';
	import { listUsers, getApiHealth } from '#lib/services/index.js';
	import { getUserRoles, fullName } from '#lib/utils/users.js';
	import { formatDate, initials } from '#lib/utils/format.js';
	import Icon from '../common/Icon.svelte';
	import UserRoles from '../common/UserRoles.svelte';
	import StatCard from '../common/StatCard.svelte';
	let busy = $state(true);
	let users = $state([]);
	let total = $state(null);
	let apiState = $state('checking');
	let usersError = $state('');
	let forbidden = $state(false);
	let alive = true;
	const shortcuts = [
		{ href: '/usuarios/nuevo', icon: 'plus', title: 'Crear una cuenta', text: 'Añade un integrante y sus roles.' },
		{ href: '/perfil', icon: 'user', title: 'Consultar mi perfil', text: 'Tu información institucional.' },
		{ href: '/salud', icon: 'activity', title: 'Ver estado de servicios', text: 'Disponibilidad de la API y la BD.' }
	];
	onMount(() => { alive = true; refresh(); return () => { alive = false; }; });
	async function refresh() {
		busy = true; usersError = ''; forbidden = false;
		const results = await Promise.allSettled([listUsers({ page: 1, page_size: 5 }), getApiHealth()]);
		if (!alive) return;
		const [directory, health] = results;
		if (directory.status === 'fulfilled') { users = directory.value.items; total = directory.value.total; }
		else {
			users = []; total = null; forbidden = directory.reason.status === 403;
			usersError = forbidden ? 'Tu cuenta no tiene permiso para consultar el directorio de usuarios.' : directory.reason.message;
		}
		apiState = health.status === 'fulfilled' && health.value.status === 'ok' ? 'online' : 'offline';
		busy = false;
	}
</script>

<div class="dashboard-title-row"><div><p class="eyebrow">TU COMUNIDAD, EN UN SOLO LUGAR</p><h1>Hola, {$session.user?.nombre?.split(' ')[0] || 'comunidad'}<span class="greeting-dot">.</span></h1><p class="page-description">Este es el resumen de tu espacio institucional.</p></div><a class="button primary" href="/usuarios/nuevo"><Icon name="plus" size={19} /> Crear usuario</a></div>

<section class="dashboard-welcome" aria-label="Bienvenida al portal"><div><span class="welcome-kicker"><span class="yellow-dot"></span> SOMOS COMUNIDAD IUB</span><h2>Personas que conectan.<br /><span>Una comunidad que avanza.</span></h2><p>Administra las cuentas de nuestra institución y encuentra tus herramientas en un mismo espacio.</p><a href="/perfil">Conoce tu perfil institucional <Icon name="arrow" size={17} /></a></div><div class="welcome-illustration" aria-hidden="true"><span class="welcome-ring"></span><span class="welcome-spark">✦</span><div class="welcome-user"><Icon name="users" size={53} /></div><span class="welcome-check"><Icon name="check" size={23} /></span></div></section>

<section class="dashboard-stats" aria-label="Resumen de la cuenta y el directorio">
	<StatCard label="Usuarios registrados" value={busy ? '…' : total ?? '—'} description={forbidden ? 'Consulta restringida por permisos' : total === null && !busy ? 'Consulta no disponible' : 'Cuentas en el directorio institucional'} icon="users" accent />
	<StatCard label="Tus roles activos" value={getUserRoles($session.user).length} description="Accesos vinculados a tu cuenta" icon="shield" />
	<StatCard label="Estado de tu cuenta" value={$session.user?.estado ? 'Activa' : 'Inactiva'} description="Información validada por el sistema" icon="user" />
	<StatCard label="API institucional" value={busy ? '…' : apiState === 'online' ? 'Disponible' : 'Sin conexión'} description="Disponibilidad de la aplicación" icon="activity" />
</section>

<div class="dashboard-columns">
	<section class="panel dashboard-directory" aria-labelledby="recent-title">
		<div class="panel-heading"><div><h2 id="recent-title">Últimos usuarios registrados</h2><p>Las cuentas más recientes de nuestra comunidad.</p></div><button class="icon-button" onclick={refresh} disabled={busy} aria-label="Actualizar resumen"><Icon name="refresh" size={19} /></button></div>
		{#if busy}<div class="empty-state compact-empty" role="status"><span class="spinner"></span><p>Cargando el directorio…</p></div>
		{:else if usersError}<div class="dashboard-empty"><span class="icon-box"><Icon name={forbidden ? 'lock' : 'info'} size={24} /></span><h3>{forbidden ? 'Un espacio con acceso por permisos' : 'No pudimos consultar los usuarios'}</h3><p role={forbidden ? 'status' : 'alert'}>{usersError}</p>{#if !forbidden}<button class="button secondary compact" onclick={refresh}>Reintentar</button>{/if}</div>
		{:else if !users.length}<div class="dashboard-empty"><span class="icon-box"><Icon name="users" size={25} /></span><h3>El directorio está listo para crecer</h3><p>Las cuentas registradas aparecerán aquí.</p></div>
		{:else}<div class="recent-users">{#each users as user (user.public_id)}<div class="recent-user"><span class="avatar">{initials(user)}</span><div class="recent-user-name"><strong>{fullName(user)}</strong><small>{user.correo}</small></div><div class="recent-user-roles"><UserRoles {user} compact /></div><span class="recent-date">{formatDate(user.creado)}</span></div>{/each}</div>{/if}
		<a class="panel-bottom-link" href="/usuarios">Ver directorio de usuarios <Icon name="arrow" size={17} /></a>
	</section>
	<section class="panel dashboard-shortcuts" aria-labelledby="shortcuts-title"><div class="panel-heading"><div><h2 id="shortcuts-title">Accesos rápidos</h2><p>Continúa con tu día.</p></div></div><div class="shortcut-list">{#each shortcuts as item}<a href={item.href}><span class="icon-box"><Icon name={item.icon} size={21} /></span><span><strong>{item.title}</strong><small>{item.text}</small></span><Icon name="chevron" size={16} /></a>{/each}</div><div class="dashboard-account-note"><span class="status-dot online"></span><span>Has iniciado sesión de forma segura.</span></div></section>
</div>

<section class="dashboard-account-panel"><span class="icon-box"><Icon name="shield" size={22} /></span><div><strong>Tus roles en la comunidad</strong><p>Las herramientas disponibles dependen de tus permisos activos.</p></div><UserRoles user={$session.user} /></section>
