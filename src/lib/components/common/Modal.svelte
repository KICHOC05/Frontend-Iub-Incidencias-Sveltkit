<script>
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	let { title, busy = false, onClose, children } = $props();
	let dialog;
	onMount(() => { dialog.showModal(); return () => { dialog.close(); }; });
</script>

<dialog class="user-modal" bind:this={dialog} aria-label={title} onclose={onClose} oncancel={(event) => { if (busy) event.preventDefault(); }}>
	<div class="user-modal-header"><h2>{title}</h2><button class="icon-button" type="button" disabled={busy} aria-label="Cerrar ventana" onclick={onClose}><Icon name="close" /></button></div>
	<div class="user-modal-content">{@render children()}</div>
</dialog>
