<script>
	import Icon from '../common/Icon.svelte';
	import logo from '#lib/assets/logo-iub.png';
	let { compact = false } = $props();
</script>

<footer class="site-footer" class:dashboard-footer={compact}><div class:shell={!compact} class="footer-inner">
	<div>{#if compact}<strong>IUB</strong>{:else}<img src={logo} alt="IUB" width="45" height="45" />{/if}<span>Institución Universitaria de Barranquilla</span></div>
	{#if compact}<a href="/salud"><Icon name="activity" size={16} /> Estado de los servicios</a>{:else}<a href="/inicio#como-reportar"><Icon name="qr" size={16} /> Cómo reportar una incidencia</a>{/if}
</div></footer>
