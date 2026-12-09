<script>
	import { onMount } from 'svelte';
	import { getPowerBiEmbedConfig } from '#lib/services/api_powerbi.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Icon from '../common/Icon.svelte';
	import LoadingState from '../common/LoadingState.svelte';

	let configuracion = $state(null);
	let cargando = $state(true);
	let error = $state('');
	let denegado = $state(false);
	let noDisponible = $state(false);
	let mensajeNoDisponible = $state('La configuración del informe de Power BI está incompleta o no es válida. Contacta al administrador del sistema.');
	let contenedor = $state();
	let controller;
	let alive = true;

	function esEmbedSeguro(valor) {
		if (typeof valor !== 'string' || !valor.trim()) return false;
		try {
			const url = new URL(valor);
			return url.protocol === 'https:' && url.hostname.toLowerCase() === 'app.powerbi.com';
		} catch {
			return false;
		}
	}

	onMount(() => {
		cargar();
		return () => { alive = false; controller?.abort(); };
	});

	async function cargar() {
		controller?.abort();
		const actual = new AbortController();
		controller = actual;
		cargando = true;
		error = '';
		denegado = false;
		noDisponible = false;
		configuracion = null;
		try {
			const resultado = await getPowerBiEmbedConfig(actual.signal);
			if (!alive || actual.signal.aborted) return;
			if (!esEmbedSeguro(resultado?.embed_url)) {
				noDisponible = true;
				return;
			}
			configuracion = resultado;
		} catch (excepcion) {
			if (!alive || actual.signal.aborted) return;
			if (excepcion?.status === 401) return;
			if (excepcion?.status === 403) { denegado = true; return; }
			if (excepcion?.status === 503) {
				noDisponible = true;
				mensajeNoDisponible = 'La integración de Power BI no está configurada en el servidor. Contacta al administrador del sistema.';
				return;
			}
			error = 'No fue posible cargar la configuración del dashboard. Intenta nuevamente.';
		} finally {
			if (alive && !actual.signal.aborted) cargando = false;
		}
	}

	async function alternarPantallaCompleta() {
		if (!contenedor) return;
		try {
			if (document.fullscreenElement) await document.exitFullscreen();
			else await contenedor.requestFullscreen();
		} catch {
			return;
		}
	}
</script>

<PageHeader
	eyebrow="ADMINISTRACIÓN / ANALÍTICA"
	title="Dashboard de incidencias"
	description="Visualización general de las incidencias reportadas en la institución."
/>

{#if denegado}
	<section class="panel powerbi-message">
		<div class="empty-state">
			<span class="icon-box"><Icon name="lock" size={25} /></span>
			<h2>Acceso no autorizado</h2>
			<p>Tu cuenta no tiene permisos para visualizar el dashboard de incidencias.</p>
			<a class="button secondary" href="/dashboard">Volver al dashboard</a>
		</div>
	</section>
{:else if noDisponible}
	<section class="panel powerbi-message">
		<div class="empty-state">
			<span class="icon-box"><Icon name="info" size={25} /></span>
			<h2>Informe no disponible</h2>
			<p>{mensajeNoDisponible}</p>
			<button class="button secondary" type="button" onclick={cargar}><Icon name="refresh" size={17} /> Reintentar</button>
		</div>
	</section>
{:else if error}
	<section class="panel powerbi-message">
		<div class="empty-state">
			<span class="icon-box"><Icon name="info" size={25} /></span>
			<h2>No se pudo cargar el dashboard</h2>
			<p>{error}</p>
			<button class="button primary" type="button" onclick={cargar}><Icon name="refresh" size={17} /> Reintentar</button>
		</div>
	</section>
{:else if cargando || !configuracion}
	<section class="panel powerbi-message">
		<LoadingState message="Cargando dashboard de incidencias..." />
	</section>
{:else}
	<section class="panel powerbi-panel">
		<div class="panel-heading">
			<div>
				<h2>Informe institucional</h2>
				<p>Datos consolidados de las incidencias registradas en el sistema.</p>
			</div>
			<button class="button secondary compact" type="button" onclick={alternarPantallaCompleta}>
				<Icon name="expand" size={16} /> Pantalla completa
			</button>
		</div>
		<div class="powerbi-frame-wrapper" bind:this={contenedor}>
			<iframe
				class="powerbi-frame"
				src={configuracion.embed_url}
				title="Dashboard de incidencias de Power BI"
				allow="fullscreen"
				allowfullscreen
				referrerpolicy="strict-origin-when-cross-origin"
			></iframe>
		</div>
		<div class="powerbi-note">
			<Icon name="info" size={18} />
			<p>El informe utiliza Secure Embed de Power BI. Si el servicio lo solicita, inicia sesión con una cuenta de Microsoft autorizada que cuente con los permisos y la licencia correspondientes.</p>
		</div>
	</section>
{/if}
