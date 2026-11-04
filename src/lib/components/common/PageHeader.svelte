<script>
	let { eyebrow = 'PORTAL INSTITUCIONAL', title, description = '', children } = $props();
</script>

<div class="page-header">
	<div><p class="eyebrow">{eyebrow}</p><h1>{title}</h1>{#if description}<p class="page-description">{description}</p>{/if}</div>
	{#if children}<div class="header-actions">{@render children()}</div>{/if}
</div>
