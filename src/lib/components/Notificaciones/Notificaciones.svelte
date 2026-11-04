<script>
    import { onMount } from 'svelte';
    import { AUX_API_BASE_URL, listNotifications, markNotificationRead, archiveNotification } from '#lib/services/api_notificaciones.js';
    import { notifications, refreshNotifications } from '#lib/stores/notifications.js';
    import PageHeader from '../common/PageHeader.svelte';
    import Alert from '../common/Alert.svelte';
    import Pagination from '../common/Pagination.svelte';
    import NotificationList from './NotificationList.svelte';
    let items = $state([]), total = $state(0), page = $state(1), unreadOnly = $state(false), busy = $state(true), mutationBusy = $state(false);
    let error = $state(''), actionError = $state('');
    let controller, sequence = 0, alive = true;
    onMount(() => {
        let revision = -1, owner = '';
        const unsubscribe = notifications.subscribe(value => {
            if (!value.owner || !value.enabled) return;
            if (value.owner !== owner) { owner = value.owner; items = []; page = 1; }
            if (value.revision !== revision) { revision = value.revision; load(page); }
        });
        if (!AUX_API_BASE_URL) { busy = false; error = 'El servicio de notificaciones aún no está habilitado.'; }
        return () => { alive = false; sequence++; controller?.abort(); unsubscribe(); };
    });
    async function load(nextPage) {
        if (!AUX_API_BASE_URL) return;
        controller?.abort(); controller = new AbortController(); const request = ++sequence;
        busy = true; error = '';
        try {
            const result = await listNotifications({ limit: 20, offset: (nextPage - 1) * 20, solo_no_leidas: unreadOnly }, controller.signal);
            if (!alive || request !== sequence) return;
            const last = Math.max(1, Math.ceil(result.total / 20));
            if (nextPage > last) { await load(last); return; }
            items = result.items; total = result.total; page = nextPage;
        } catch (exception) { if (alive && request === sequence) error = exception.message; }
        finally { if (alive && request === sequence) busy = false; }
    }
    async function change(item, read = null) {
        if (mutationBusy) return;
        mutationBusy = true; actionError = '';
        try {
            if (read === null) await archiveNotification(item.public_id); else await markNotificationRead(item.public_id, read);
            await refreshNotifications(true);
            if (alive) await load(page);
        } catch (exception) { if (alive) actionError = exception.message; }
        finally { if (alive) mutationBusy = false; }
    }
</script>
<PageHeader eyebrow="MI ESPACIO" title="Notificaciones" description="Consulta tus avisos, organiza los pendientes y conserva el historial de lectura." />
<Alert message={actionError} />
<section class="panel notifications-panel">
    <form class="filters notification-filters" onsubmit={(event) => { event.preventDefault(); load(1); }}><div class="field"><label for="notification-filter">Mostrar</label><select id="notification-filter" bind:value={unreadOnly}><option value={false}>Todas</option><option value={true}>Sólo no leídas</option></select></div><button class="button primary" disabled={busy || mutationBusy} type="submit">Filtrar</button><button class="button secondary" disabled={busy || mutationBusy} type="button" onclick={() => { load(page); refreshNotifications(true); }}>Actualizar</button><p class="muted">{$notifications.unread} sin leer</p></form>
    {#if error}<div class="table-feedback"><Alert message={error} />{#if AUX_API_BASE_URL}<button class="button secondary" onclick={() => { load(page); refreshNotifications(true); }}>Reintentar notificaciones</button>{/if}</div>
    {:else}<NotificationList {items} {busy} {mutationBusy} onRead={(item, read) => change(item, read)} onArchive={(item) => change(item)} />{/if}
    {#if !busy && !error}<Pagination {page} {total} busy={mutationBusy} noun="notificaciones" onPageChange={load} />{/if}
</section>
