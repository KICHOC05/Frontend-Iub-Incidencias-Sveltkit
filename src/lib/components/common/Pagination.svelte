<script>
    import Icon from './Icon.svelte';
    let { page = 1, pageSize = 20, total = 0, busy = false, noun = 'registros', showRange = false, onPageChange } = $props();
    let pages = $derived(Math.max(1, Math.ceil(total / pageSize)));
    let first = $derived(total ? (page - 1) * pageSize + 1 : 0);
    let last = $derived(Math.min(page * pageSize, total));
</script>

<div class="pagination">
    {#if showRange}<p aria-live="polite">Mostrando <strong>{first}–{last}</strong> de <strong>{total}</strong> {noun}</p>
    {:else}<p aria-live="polite">{total} {noun} · Página {page} de {pages}</p>{/if}
    <div>
        <button class="button secondary compact" type="button" disabled={busy || page <= 1} onclick={() => onPageChange(page - 1)}>{#if showRange}<Icon name="back" size={16} />{/if}Anterior</button>
        {#if showRange}<span>Página {page} de {pages}</span>{/if}
        <button class="button secondary compact" type="button" disabled={busy || page >= pages} onclick={() => onPageChange(page + 1)}>Siguiente{#if showRange}<Icon name="arrow" size={16} />{/if}</button>
    </div>
</div>
