<script>
	import { onMount } from 'svelte';
	import { getWelcome, getApiHealth, getDatabaseHealth } from '#lib/services/index.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Icon from '../common/Icon.svelte';
	let busy = $state(false);
	let checkedAt = $state('');
	const checks = [
		{ name: 'Portal de la API', description: 'Respuesta del servicio institucional.', icon: 'server', request: getWelcome },
		{ name: 'API institucional', description: 'Disponibilidad de la aplicación.', icon: 'activity', request: getApiHealth },
		{ name: 'Base de datos', description: 'Conexión del servicio con PostgreSQL.', icon: 'database', request: getDatabaseHealth }
	];
	let results = $state(checks.map(() => ({ state: 'idle', message: 'Sin comprobar', detail: '' })));
	let allHealthy = $derived(results.every((result) => result.state === 'ok'));
	let hasError = $derived(results.some((result) => result.state === 'error'));
	onMount(() => { refresh(); });

	async function refresh() {
		if (busy) return;
		busy = true;
		results = checks.map(() => ({ state: 'loading', message: 'Comprobando…', detail: '' }));
		await Promise.all(checks.map(async (check, index) => {
			try {
				const response = await check.request();
				if (index === 0 ? !response?.mensaje : response?.status !== 'ok') throw new Error('El servicio respondió con un estado inesperado.');
				results[index] = { state: 'ok', message: 'Disponible', detail: response.mensaje || (response.database === 'connected' ? 'Conexión establecida correctamente.' : 'La API responde correctamente.') };
			} catch (error) { results[index] = { state: 'error', message: 'No disponible', detail: error.message }; }
		}));
		checkedAt = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'America/Bogota' }).format(new Date());
		busy = false;
	}
</script>

<svelte:head><title>Estado de servicios | IUB</title></svelte:head>
<PageHeader eyebrow="DISPONIBILIDAD" title="Estado de los servicios" description="Consulta la conexión y disponibilidad de los servicios institucionales."><button class="button primary" onclick={refresh} disabled={busy}><Icon name="refresh" size={18} /> {busy ? 'Comprobando…' : 'Comprobar de nuevo'}</button></PageHeader>
<div class="health-overview" class:healthy={allHealthy} class:degraded={hasError} aria-live="polite"><span class="health-overview-icon"><Icon name={allHealthy ? 'check' : hasError ? 'info' : 'activity'} size={28} /></span><div><h2>{busy ? 'Comprobando los servicios' : allHealthy ? 'Todos los servicios están disponibles' : hasError ? 'Algunos servicios requieren atención' : 'Estado pendiente de comprobar'}</h2><p>{busy ? 'Estamos consultando el estado actual de cada servicio.' : 'El resultado corresponde a la última consulta realizada.'}</p></div></div>
<div class="health-grid">
	{#each checks as check, index}
		{@const result = results[index]}
		<article class="panel health-card"><div class="service-card-top"><span class="icon-box"><Icon name={check.icon} size={27} /></span><span class="badge" class:success={result.state === 'ok'} class:danger={result.state === 'error'} class:neutral={result.state === 'loading' || result.state === 'idle'}><span></span>{result.message}</span></div><h2>{check.name}</h2><p>{check.description}</p><div class="health-detail" aria-live="polite">{#if result.state === 'loading'}<span class="spinner"></span> Consultando servicio…{:else}{result.detail || 'Realiza una comprobación para consultar el estado.'}{/if}</div></article>
	{/each}
</div>
<div class="health-timestamp"><Icon name="refresh" size={16} /><span>{checkedAt ? `Última comprobación: ${checkedAt} (Colombia)` : 'Esperando la primera comprobación.'}</span></div>
