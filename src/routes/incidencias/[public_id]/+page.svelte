<script>
    import { page } from '$app/state';
    import AdminView from '#lib/components/common/AdminView.svelte';
    import View from '#lib/components/Incidencias/IncidenciaDetalle.svelte';
</script>
<svelte:head><title>Detalle de incidencia | IUB</title></svelte:head>
<AdminView>{#key page.params.public_id}<View publicId={page.params.public_id} />{/key}</AdminView>
