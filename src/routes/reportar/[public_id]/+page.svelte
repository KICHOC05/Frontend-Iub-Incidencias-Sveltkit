<script>
	import { page } from '$app/state';
	import ScanLocation from '#lib/components/QrUbicacion/ScanLocation.svelte';
</script>

{#key page.params.public_id}<ScanLocation qrId={page.params.public_id} />{/key}
