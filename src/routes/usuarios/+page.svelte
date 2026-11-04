<script>
	import ProtectedView from '#lib/components/common/ProtectedView.svelte';
	import Usuarios from '#lib/components/Usuarios/Usuarios.svelte';
</script>

<svelte:head><title>Usuarios | IUB</title></svelte:head>
<ProtectedView><Usuarios /></ProtectedView>
