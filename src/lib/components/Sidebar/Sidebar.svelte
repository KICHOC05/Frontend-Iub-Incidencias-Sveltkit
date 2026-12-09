<script>
	import logo from '#lib/assets/logo-iub.png';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { logout } from '#lib/services/index.js';
	import { session } from '#lib/stores/session.js';
	import { getUserRoles } from '#lib/utils/users.js';
	import Icon from '../common/Icon.svelte';
	let { open = $bindable(false) } = $props();
	let dialog = $state();
	let admin = $derived(getUserRoles($session.user).some((role) => role.codigo === 'ADMINISTRADOR'));
	let roleCodes = $derived(getUserRoles($session.user).map((role) => role.codigo));
	const links = [
		{ href: '/dashboard', label: 'Resumen', icon: 'grid', group: 'PRINCIPAL' },
		{ href: '/usuarios', label: 'Usuarios', icon: 'users', group: 'COMUNIDAD' },
		{ href: '/usuarios/nuevo', label: 'Crear usuario', icon: 'plus', group: '' },
		{ href: '/roles', label: 'Roles', icon: 'shield', group: 'ACCESOS', admin: true },
		{ href: '/modulos', label: 'Módulos', icon: 'grid', group: '', admin: true },
		{ href: '/usuarios-rol', label: 'Usuarios y roles', icon: 'users', group: '', admin: true },
		{ href: '/moduloxrol', label: 'Permisos por rol', icon: 'lock', group: '', admin: true },
		{ href: '/incidencias', label: 'Incidencias', icon: 'activity', group: 'INCIDENCIAS', admin: true },
		{ href: '/reportes', label: 'Reportes', icon: 'download', group: '', admin: true },
		{ href: '/dashboard-incidencias', label: 'Dashboard de incidencias', icon: 'grid', group: '', admin: true },
		{ href: '/prioridades', label: 'Prioridades', icon: 'activity', group: '', roles: ['ADMINISTRADOR', 'DOCENTE'] },
		{ href: '/categorias-incidencia', label: 'Categorías de incidencia', icon: 'grid', group: '', admin: true },
		{ href: '/estados-incidencia', label: 'Estados de incidencia', icon: 'check', group: '', admin: true },
		{ href: '/edificios', label: 'Edificios', icon: 'building', group: 'CAMPUS', admin: true },
		{ href: '/ubicaciones', label: 'Ubicaciones', icon: 'pin', group: '', admin: true },
		{ href: '/qr-ubicacion', label: 'Códigos QR', icon: 'qr', group: '', admin: true },
		{ href: '/perfil', label: 'Mi perfil', icon: 'user', group: 'MI ESPACIO' },
		{ href: '/notificaciones', label: 'Notificaciones', icon: 'bell', group: '' },
		{ href: '/salud', label: 'Estado de servicios', icon: 'activity', group: '' }
	];
	const active = (href) => page.url.pathname === href || (href === '/incidencias' && page.url.pathname.startsWith('/incidencias/'));
	async function signOut() { open = false; logout(); await goto('/login'); }
	$effect(() => { if (dialog) { if (open && !dialog.open) dialog.showModal(); else if (!open && dialog.open) dialog.close(); } });
	onMount(() => {
		const desktop = matchMedia('(min-width: 901px)');
		const closeOnDesktop = () => { if (desktop.matches) open = false; };
		desktop.addEventListener('change', closeOnDesktop);
		return () => desktop.removeEventListener('change', closeOnDesktop);
	});
</script>

{#snippet navigation(mobile)}
	<div class="sidebar-brand-row"><a class="sidebar-brand" href="/dashboard" onclick={() => open = false}><span class="sidebar-logo"><img src={logo} alt="IUB" width="42" height="42" /></span><span><strong>IUB <span>Incidencias</span></strong><small>PORTAL INSTITUCIONAL</small></span></a>{#if mobile}<button class="icon-button sidebar-close" aria-label="Cerrar navegación" onclick={() => open = false}><Icon name="close" /></button>{/if}</div>
	<p class="sidebar-caption">Un espacio para nuestra comunidad.</p>
	<nav class="sidebar-nav" aria-label={mobile ? 'Menú móvil' : 'Menú del dashboard'}>
		{#each links as link}
			{#if (!link.admin || admin) && (!link.roles || link.roles.some((role) => roleCodes.includes(role)))}
			{#if link.group}<p class="sidebar-group">{link.group}</p>{/if}
			<a href={link.href} class:active={active(link.href)} aria-current={active(link.href) ? 'page' : undefined} onclick={() => open = false}><Icon name={link.icon} size={19} /><span>{link.label}</span>{#if active(link.href)}<span class="nav-active-dot"></span>{/if}</a>
			{/if}
		{/each}
	</nav>
	<div class="sidebar-bottom"><div class="sidebar-note"><Icon name="shield" size={22} /><strong>Tu cuenta, tu espacio.</strong><p>Accede a las herramientas disponibles para tu comunidad.</p></div>{#if $session.token}<button class="sidebar-logout" onclick={signOut}><Icon name="logout" size={19} /> Cerrar sesión</button>{:else}<a class="sidebar-logout" href="/login"><Icon name="lock" size={19} /> Iniciar sesión</a>{/if}<small>Institución Universitaria de Barranquilla</small></div>
{/snippet}

<aside class="dashboard-sidebar desktop-sidebar">{@render navigation(false)}</aside>
<dialog id="mobile-navigation" class="mobile-sidebar-dialog" bind:this={dialog} onclose={() => open = false} onpointerdown={(event) => { if (event.target === dialog) open = false; }} aria-label="Navegación del dashboard"><div class="dashboard-sidebar">{@render navigation(true)}</div></dialog>
