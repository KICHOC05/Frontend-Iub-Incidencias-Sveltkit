<script>
	import { page } from '$app/state';
	import { session } from '#lib/stores/session.js';
	import { fullName, getUserRoles, roleNames } from '#lib/utils/users.js';
	import { initials } from '#lib/utils/format.js';
	import Navbar from '../Navbar/Navbar.svelte';
	import Icon from '../common/Icon.svelte';
	import NotificationBell from '../Notificaciones/NotificationBell.svelte';
	let { dashboard = false, menuOpen = false, onToggleMenu = () => {} } = $props();
	let section = $derived(({ '/notificaciones': 'Notificaciones', '/categorias-incidencia': 'Categorías de incidencia', '/prioridades': 'Prioridades', '/estados-incidencia': 'Estados de incidencia', '/roles': 'Roles', '/modulos': 'Módulos', '/usuarios-rol': 'Usuarios y roles', '/moduloxrol': 'Permisos por rol', '/edificios': 'Edificios', '/ubicaciones': 'Ubicaciones', '/qr-ubicacion': 'Códigos QR', '/dashboard-incidencias': 'Dashboard de incidencias' })[page.url.pathname] || (page.url.pathname.startsWith('/incidencias') ? 'Incidencias' : page.url.pathname.startsWith('/usuarios') ? 'Usuarios' : page.url.pathname === '/perfil' ? 'Mi perfil' : page.url.pathname === '/salud' ? 'Estado de servicios' : 'Resumen'));
</script>

{#if dashboard}
	<header class="dashboard-header">
		<div class="dashboard-header-left">
			<button class="icon-button sidebar-toggle" aria-label="Abrir navegación" aria-expanded={menuOpen} aria-controls="mobile-navigation" onclick={onToggleMenu}><Icon name="menu" size={23} /></button>
			<nav class="dashboard-breadcrumb" aria-label="Ruta de navegación"><a href="/dashboard">Portal institucional</a><Icon name="chevron" size={14} /><span>{section}</span></nav>
		</div>
		<div class="dashboard-header-account">
			{#if $session.user}
				<NotificationBell />
				<span class="header-session"><span class="status-dot online"></span> Sesión activa</span>
				<a class="dashboard-account" href="/perfil" aria-label="Ver mi perfil">
					<span class="avatar">{initials($session.user)}</span>
					<span><strong>{fullName($session.user)}</strong><small title={roleNames($session.user)}>{getUserRoles($session.user).length > 1 ? `${getUserRoles($session.user).length} roles activos` : roleNames($session.user)}</small></span>
					<Icon name="chevron" size={15} />
				</a>
			{:else}<a class="button primary compact" href="/login"><Icon name="lock" size={16} /> Iniciar sesión</a>{/if}
		</div>
	</header>
{:else}
	<Navbar />
{/if}
