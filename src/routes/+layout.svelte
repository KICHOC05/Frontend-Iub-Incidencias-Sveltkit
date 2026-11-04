<script>
	import logo from '#lib/assets/logo-iub.png';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Header from '#lib/components/Header/Header.svelte';
	import Sidebar from '#lib/components/Sidebar/Sidebar.svelte';
	import Footer from '#lib/components/Footer/Footer.svelte';
	import { initializeSession } from '#lib/services/index.js';
	import { expireSessionIfNeeded } from '#lib/stores/session.js';
	import { startNotificationSync } from '#lib/stores/notifications.js';
	import '#lib/styles/app.css';
	import '#lib/styles/dashboard.css';
	let { children } = $props();
	let menuOpen = $state(false);
	let dashboard = $derived(!['/', '/inicio', '/login'].includes(page.url.pathname) && !page.url.pathname.startsWith('/reportar/'));
	$effect(() => { page.url.pathname; menuOpen = false; });
	onMount(() => {
		const stopNotifications = startNotificationSync();
		initializeSession();
		const timer = setInterval(expireSessionIfNeeded, 15000);
		return () => { clearInterval(timer); stopNotifications(); };
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={logo} />
	<meta name="theme-color" content="#1c243b" />
	<meta name="description" content="Portal de incidencias de la Institución Universitaria de Barranquilla. Escanea el QR de la ubicación y reporta lo que ocurre en nuestro campus." />
</svelte:head>

<a class="skip-link" href="#contenido">Saltar al contenido</a>
{#if dashboard}
	<div class="dashboard-frame">
		<Sidebar bind:open={menuOpen} />
		<div class="dashboard-workspace">
			<Header dashboard {menuOpen} onToggleMenu={() => menuOpen = !menuOpen} />
			<main id="contenido" class="dashboard-content" tabindex="-1">{@render children()}</main>
			<Footer compact />
		</div>
	</div>
{:else}
	<Header />
	<main id="contenido" class="shell main-content" tabindex="-1">{@render children()}</main>
	<Footer />
{/if}
