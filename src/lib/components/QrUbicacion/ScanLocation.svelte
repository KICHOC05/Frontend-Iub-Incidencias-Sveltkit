<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { session } from '#lib/stores/session.js';
	import { getQrContext } from '#lib/services/api_catalogos.js';
	import { saveIncidentLocation, clearIncidentLocation } from '#lib/stores/incident_location.js';
	import Icon from '../common/Icon.svelte';
	import Alert from '../common/Alert.svelte';
	import LoadingState from '../common/LoadingState.svelte';
	import RoleView from '../common/RoleView.svelte';
	import IncidenciaForm from '../Incidencias/IncidenciaForm.svelte';
	let { qrId } = $props();
	let context = $state(null), busy = $state(true), error = $state(''), redirecting = $state(false);
	onMount(() => { load(); });
	async function load() {
		busy = true; error = ''; context = null;
		try { const result = await getQrContext(qrId); saveIncidentLocation(result); context = result; }
		catch (exception) { clearIncidentLocation(); error = exception.status === 410 ? 'Este QR venció o su ubicación está inactiva. Solicita un código vigente al administrador.' : exception.status === 404 || exception.status === 422 ? 'No encontramos un código QR válido para esta ubicación.' : exception.message; }
		finally { busy = false; }
	}
	$effect(() => {
		if (context && $session.ready && !$session.user && !redirecting) {
			redirecting = true;
			goto(`/login?next=${encodeURIComponent(`/reportar/${qrId}`)}`, { replaceState: true });
		}
	});
</script>

<svelte:head><title>Registrar incidencia | IUB</title></svelte:head>
{#if context && $session.ready && $session.user && !busy && !error}
	<RoleView allowedRoles={['ESTUDIANTE', 'DOCENTE', 'ADMINISTRADOR']}><IncidenciaForm {context} /></RoleView>
{:else}<section class="scan-location panel">
	<span class="icon-box"><Icon name="pin" size={30} /></span><p class="eyebrow">UBICACIÓN RECIBIDA DEL QR</p>
	{#if busy || !$session.ready}<h1>Validando ubicación…</h1><LoadingState message="" compact />
	{:else if error}<h1>No pudimos validar el QR</h1><Alert message={error} /><button class="button secondary" onclick={load}>Reintentar</button>
	{:else}<h1>Ubicación identificada</h1><p>Te estamos llevando al inicio de sesión…</p><span class="spinner"></span>{/if}
</section>
{/if}
