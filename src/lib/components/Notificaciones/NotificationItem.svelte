<script>
    import { session } from '#lib/stores/session.js';
    import { getUserRoles } from '#lib/utils/users.js';
    import { formatDate } from '#lib/utils/format.js';
    import Icon from '../common/Icon.svelte';
    let { item, busy = false, onRead, onArchive } = $props();
    let payload = $derived.by(() => {
        if (typeof item.payload === 'string') { try { return JSON.parse(item.payload) || {}; } catch { return {}; } }
        return item.payload && typeof item.payload === 'object' ? item.payload : {};
    });
    let title = $derived(typeof payload.titulo === 'string' ? payload.titulo : 'Notificación institucional');
    let adminLink = $derived(item.tipo_destinatario === 'ADMINISTRADOR' && getUserRoles($session.user).some(role => role.codigo === 'ADMINISTRADOR') && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.incidencia_public_id || '') ? `/incidencias/${payload.incidencia_public_id}` : '');
</script>
<article class="notification-item" class:unread={!item.leida_en} aria-label={title}>
    <span class="icon-box"><Icon name={item.leida_en ? 'check' : 'bell'} size={23} /></span>
    <div class="notification-content"><div class="notification-heading"><h2>{title}</h2>{#if !item.leida_en}<span class="badge success">Sin leer</span>{/if}</div>
        {#if typeof payload.mensaje === 'string'}<p>{payload.mensaje}</p>{/if}
        {#if typeof payload.folio === 'string'}<p class="notification-folio">{payload.folio}</p>{/if}
        {#if typeof payload.ubicacion_nombre === 'string'}<p class="muted">{payload.ubicacion_nombre}</p>{/if}
        <small>{formatDate(item.creado)}</small>
        <div class="notification-actions"><button class="button secondary compact" disabled={busy} onclick={() => onRead(item, !item.leida_en)}>{item.leida_en ? 'Marcar no leída' : 'Marcar leída'}</button><button class="button secondary compact" disabled={busy} onclick={() => onArchive(item)}>Archivar</button>{#if adminLink}<a class="button primary compact" href={adminLink}>Ver incidencia</a>{/if}</div>
    </div>
</article>
