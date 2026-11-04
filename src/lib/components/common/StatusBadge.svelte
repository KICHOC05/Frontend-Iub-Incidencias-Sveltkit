<script>
    let { active = false, activeLabel = 'Activo', inactiveLabel = 'Inactivo', dot = false } = $props();
</script>

<span class="badge" class:success={active} class:neutral={!active}>{#if dot}<span></span>{/if}{active ? activeLabel : inactiveLabel}</span>
