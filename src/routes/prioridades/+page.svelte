<script>
    import RoleView from '#lib/components/common/RoleView.svelte';
    import View from '#lib/components/Prioridades/Prioridades.svelte';
</script>
<svelte:head><title>Prioridades | IUB</title></svelte:head>
<RoleView allowedRoles={['ADMINISTRADOR', 'ESTUDIANTE', 'DOCENTE']}><View /></RoleView>
