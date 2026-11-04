<script>
	import { deactivateUser } from '#lib/services/index.js';
	import { fullName } from '#lib/utils/users.js';
	import Modal from '../common/Modal.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	let { user, ownAccount = false, onClose, onSaved } = $props();
	let busy = $state(false);
	let error = $state('');
	async function confirm() {
		if (busy) return;
		busy = true; error = '';
		try { const saved = await deactivateUser(user.public_id); onSaved(saved); }
		catch (exception) { error = exception.status === 403 ? 'Tu cuenta no tiene permiso para dar de baja usuarios.' : exception.status === 404 ? 'Esta cuenta ya no está disponible. Actualiza el directorio.' : exception.message; }
		finally { busy = false; }
	}
</script>

<Modal title="Confirmar baja de usuario" {busy} {onClose}>
	<div class="deactivation-target"><span class="icon-box"><Icon name="userOff" size={27} /></span><div><strong>{fullName(user)}</strong><p>{user.correo}</p></div></div>
	<p class="mutation-description">La cuenta quedará <strong>inactiva</strong> y perderá el acceso al sistema. Sus datos y relaciones se conservarán.</p>
	{#if ownAccount}<div class="self-deactivation-note" role="note">Esta es tu propia cuenta. Al confirmar se cerrará tu sesión.</div>{/if}
	<Alert message={error} />
	<div class="form-actions"><button class="button danger" disabled={busy} onclick={confirm}>{#if busy}<span class="spinner"></span> Dando de baja…{:else}<Icon name="userOff" size={18} /> Confirmar baja{/if}</button><button class="button secondary" disabled={busy} onclick={onClose}>Cancelar</button></div>
</Modal>
