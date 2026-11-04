<script>
	import Icon from './Icon.svelte';
	let { message = '', kind = 'error' } = $props();
</script>

{#if message}
	<div class="alert alert-{kind}" role={kind === 'error' ? 'alert' : 'status'}>
		<Icon name={kind === 'success' ? 'check' : 'info'} /><span>{message}</span>
	</div>
{/if}
