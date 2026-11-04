<script>
    import { onMount } from 'svelte';
    import { getIncident } from '#lib/services/api_incidencias.js';
    import Alert from '../common/Alert.svelte';
    import LoadingState from '../common/LoadingState.svelte';
    import IncidenciaDetails from './IncidenciaDetails.svelte';
    let { publicId } = $props();
    let record = $state(null), busy = $state(true), error = $state('');
    let alive = true;
    onMount(() => { load(); return () => { alive = false; }; });
    async function load() {
        busy = true; error = '';
        try { const result = await getIncident(publicId); if (alive) record = result; }
        catch (exception) { if (alive) error = exception.message; }
        finally { if (alive) busy = false; }
    }
</script>
<a class="back-link" href="/incidencias">← Volver a incidencias</a>
{#if busy}<LoadingState message="Cargando incidencia…" />
{:else if error}<Alert message={error} /><button class="button secondary" onclick={load}>Reintentar consulta</button>
{:else if record}<IncidenciaDetails {record} />{/if}
