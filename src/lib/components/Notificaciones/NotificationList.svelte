<script>
    import NotificationItem from './NotificationItem.svelte';
    import LoadingState from '../common/LoadingState.svelte';
    let { items = [], busy = false, mutationBusy = false, onRead, onArchive } = $props();
</script>
{#if busy}<LoadingState message="Cargando notificaciones…" />
{:else if !items.length}<div class="empty-state"><h2>No hay notificaciones para mostrar</h2><p>Aquí aparecerán los avisos de tus incidencias.</p></div>
{:else}<div class="notification-list">{#each items as item (item.public_id)}<NotificationItem {item} busy={mutationBusy} {onRead} {onArchive} />{/each}</div>{/if}
