<script>
	import ProtectedView from '#lib/components/common/ProtectedView.svelte';
	import CrearUsuario from '#lib/components/Usuarios/CrearUsuario.svelte';
</script>

<svelte:head><title>Crear usuario | IUB</title></svelte:head>
<ProtectedView><CrearUsuario /></ProtectedView>
