<script>
	import logo from '#lib/assets/logo-iub.png';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { session } from '#lib/stores/session.js';
	import { logout } from '#lib/services/index.js';
	import { initials } from '#lib/utils/format.js';
	import { roleNames } from '#lib/utils/users.js';
	import Icon from '../common/Icon.svelte';
	import NotificationBell from '../Notificaciones/NotificationBell.svelte';
	let menuOpen = $state(false);
	let hydrated = $state(false);
	onMount(() => { hydrated = true; });
	const links = [
		{ href: '/inicio', label: 'Inicio', icon: 'home' },
		{ href: '/inicio#como-reportar', label: 'Cómo reportar', icon: 'qr' },
		{ href: '/inicio#que-reportar', label: 'Qué reportar', icon: 'pin' }
	];
	const active = (href) => href === '/inicio' ? ['/', '/inicio'].includes(page.url.pathname) && !page.url.hash : href === page.url.pathname + page.url.hash;
	async function signOut() { logout(); menuOpen = false; await goto('/login'); }
</script>

<div class="institutional-bar"><div class="shell"><span>Institución Universitaria de Barranquilla</span><span class="institutional-caption">Cuidamos nuestro campus</span></div></div>
<header class="site-header">
	<div class="shell header-inner">
		<a class="brand" href="/inicio" aria-label="IUB, ir al inicio">
			<img src={logo} alt="Logo de la Institución Universitaria de Barranquilla" width="66" height="66" />
			<span class="brand-copy"><strong>IUB <span>Incidencias</span></strong><small>Portal de incidencias</small></span>
		</a>
		<button class="menu-toggle icon-button" disabled={!hydrated} aria-label="Abrir o cerrar navegación" aria-expanded={menuOpen} aria-controls="main-navigation" onclick={() => menuOpen = !menuOpen}><Icon name="menu" size={25} /></button>
		<nav id="main-navigation" class:open={menuOpen} aria-label="Navegación principal">
			{#each links as link}
				<a href={link.href} class:active={active(link.href)} aria-current={active(link.href) ? 'page' : undefined} onclick={() => menuOpen = false}><Icon name={link.icon} size={18} />{link.label}</a>
			{/each}
		</nav>
		<div class="account-actions">
			{#if $session.user}
				<NotificationBell />
				<a href="/perfil" class="account-link" aria-label="Ver mi perfil"><span class="avatar small">{initials($session.user)}</span><span class="account-name">{$session.user.nombre}<small>{roleNames($session.user)}</small></span></a>
				<button class="icon-button" onclick={signOut} aria-label="Cerrar sesión" title="Cerrar sesión"><Icon name="logout" /></button>
			{:else}
				<a href="/login" class="button primary compact"><Icon name="lock" size={16} /> Iniciar sesión</a>
			{/if}
		</div>
	</div>
</header>
