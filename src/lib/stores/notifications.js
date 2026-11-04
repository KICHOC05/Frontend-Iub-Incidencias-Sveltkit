import { writable } from 'svelte/store';
import { session } from './session.js';
import { AUX_API_BASE_URL, getNotificationSummary } from '#lib/services/api_notificaciones.js';

const empty = { enabled: !!AUX_API_BASE_URL, owner: '', total: 0, unread: 0, loading: false, error: '', revision: 0 };
export const notifications = writable({ ...empty });
let owner = '', controller, timer, sequence = 0, pending, running = false;
function cancel() { sequence++; controller?.abort(); clearTimeout(timer); pending = null; }
function schedule() { clearTimeout(timer); if (running && owner && !document.hidden) timer = setTimeout(() => refreshNotifications(), 30000); }

export function refreshNotifications(force = false) {
    if (!running || !owner || document.hidden || !AUX_API_BASE_URL) return Promise.resolve();
    if (pending && !force) return pending;
    cancel(); controller = new AbortController(); const current = sequence;
    notifications.update(value => ({ ...value, loading: true }));
    pending = getNotificationSummary(controller.signal).then(result => {
        if (current === sequence) notifications.update(value => ({ ...value, total: result.total, unread: result.no_leidas, error: '', revision: value.revision + 1 }));
    }).catch(error => {
        if (current === sequence) notifications.update(value => ({ ...value, error: error.message }));
    }).finally(() => {
        if (current === sequence) { pending = null; notifications.update(value => ({ ...value, loading: false })); schedule(); }
    });
    return pending;
}

export function startNotificationSync() {
    running = true;
    const unsubscribe = session.subscribe(value => {
        const next = value.ready && value.user && value.token ? `${value.token}:${value.user.public_id}:${(value.user.roles || []).map(role => role.codigo).sort().join(',')}` : '';
        if (next === owner) return;
        cancel(); owner = next;
        notifications.set({ ...empty, owner: next });
        if (owner) refreshNotifications();
    });
    const visibility = () => { if (document.hidden) cancel(); else refreshNotifications(true); };
    document.addEventListener('visibilitychange', visibility);
    return () => { running = false; cancel(); owner = ''; unsubscribe(); document.removeEventListener('visibilitychange', visibility); notifications.set({ ...empty }); };
}
