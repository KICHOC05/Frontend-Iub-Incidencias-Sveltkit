<script>
    import { notifications } from '#lib/stores/notifications.js';
    import Icon from '../common/Icon.svelte';
</script>
{#if $notifications.enabled}
    <a class="notification-bell icon-button" href="/notificaciones" aria-label={`Abrir notificaciones${$notifications.unread ? `, ${$notifications.unread} sin leer` : ''}`} title={$notifications.error ? 'Notificaciones: conexión pendiente' : 'Mis notificaciones'}>
        <Icon name="bell" size={22} />{#if $notifications.unread > 0}<span class="notification-counter">{$notifications.unread > 99 ? '99+' : $notifications.unread}</span>{/if}
    </a>
{/if}
