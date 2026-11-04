<script>
	import { session } from '#lib/stores/session.js';
	import { initializeSession } from '#lib/services/index.js';
	import { page } from '$app/state';
	import Icon from './Icon.svelte';
	import Alert from './Alert.svelte';
	import LoadingState from './LoadingState.svelte';
	let { children } = $props();
</script>

{#if !$session.ready}
	<LoadingState message="Validando tu sesión…" />
{:else if $session.user}
	{@render children()}
{:else}
	<div class="access-panel">
		<div class="icon-box"><Icon name="lock" size={28} /></div>
		<p class="eyebrow">ACCESO A TU CUENTA</p>
		<h1>{$session.token ? 'No pudimos validar tu sesión' : 'Inicia sesión para continuar'}</h1>
		<p>Accede con tu correo institucional para consultar esta sección.</p>
		<Alert message={$session.error} />
		{#if $session.token}
			<button class="button primary" onclick={() => initializeSession(true)}><Icon name="refresh" /> Reintentar</button>
		{:else}
			<a class="button primary" href="/login?next={encodeURIComponent(page.url.pathname + page.url.search)}">Iniciar sesión <Icon /></a>
		{/if}
	</div>
{/if}
