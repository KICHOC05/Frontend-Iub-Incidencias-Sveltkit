<script>
	import Icon from './Icon.svelte';
	let { label, value = '—', description = '', icon = 'users', accent = false } = $props();
</script>

<article class="stat-card" class:accent><div class="stat-card-heading"><span>{label}</span><span class="stat-icon"><Icon name={icon} size={20} /></span></div><strong class="stat-value">{value}</strong><p>{description}</p></article>
