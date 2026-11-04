<script>
    let { message = 'Cargando…', compact = false } = $props();
</script>

<div class="empty-state" class:compact-empty={compact} role="status"><span class="spinner" aria-hidden="true"></span>{#if message}<p>{message}</p>{/if}</div>
