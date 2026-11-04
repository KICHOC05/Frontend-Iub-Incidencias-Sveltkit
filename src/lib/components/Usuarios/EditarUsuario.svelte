<script>
	import { untrack } from 'svelte';
	import { updateUser, roles } from '#lib/services/index.js';
	import { getUserRoles, fullName } from '#lib/utils/users.js';
	import Modal from '../common/Modal.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	let { user, onClose, onSaved } = $props();
	// El componente se monta con una nueva seleccion y conserva un borrador local.
	const original = untrack(() => ({ ...user, roles: getUserRoles(user).map((role) => ({ ...role })) }));
	const originalCodes = original.roles.map((role) => role.codigo).sort();
	const options = [...roles, ...original.roles.filter((role) => !roles.some((known) => known.codigo === role.codigo))];
	let nombre = $state(original.nombre);
	let apellido = $state(original.apellido);
	let correo = $state(original.correo);
	let selectedRoles = $state([...originalCodes]);
	let password = $state('');
	let confirmation = $state('');
	let busy = $state(false);
	let error = $state('');
	let fields = $state({});
	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		error = ''; fields = {};
		const changes = {};
		if (!nombre.trim() || !apellido.trim()) { error = 'El nombre y el apellido no pueden estar vacíos.'; return; }
		for (const [key, value] of Object.entries({ nombre: nombre.trim(), apellido: apellido.trim(), correo: correo.trim().toLowerCase() })) {
			if (value !== original[key]) changes[key] = value;
		}
		if (JSON.stringify([...selectedRoles].sort()) !== JSON.stringify(originalCodes)) {
			if (!selectedRoles.length) { error = 'Selecciona al menos un rol para cambiar los roles de la cuenta.'; return; }
			changes.rol_codigos = [...selectedRoles];
		}
		if (password || confirmation) {
			if (password.length < 8 || password.length > 128) { error = 'La contraseña debe tener entre 8 y 128 caracteres.'; return; }
			if (password !== confirmation) { error = 'Las contraseñas no coinciden.'; return; }
			changes.password = password;
		}
		if (!Object.keys(changes).length) { error = 'Modifica al menos un campo antes de guardar.'; return; }
		busy = true;
		try {
			const saved = await updateUser(original.public_id, changes);
			password = ''; confirmation = '';
			onSaved(saved);
		} catch (exception) {
			error = exception.status === 403 ? 'Tu cuenta no tiene permiso para editar usuarios.' : exception.status === 404 ? 'Esta cuenta ya no está disponible. Cierra la ventana y actualiza el directorio.' : exception.message;
			fields = exception.fields || {};
		} finally { busy = false; }
	}
</script>

<Modal title="Editar usuario" {busy} {onClose}>
	<p class="mutation-description">Edita la cuenta de <strong>{fullName(original)}</strong>. Sólo se guardarán los campos modificados.</p>
	<Alert message={error} />
	<form onsubmit={submit}>
		<fieldset disabled={busy}>
			<div class="form-grid">
				<div class="field"><label for="edit-name">Nombre</label><input id="edit-name" bind:value={nombre} required maxlength="100" aria-invalid={!!fields.nombre} />{#if fields.nombre}<small class="field-error">{fields.nombre}</small>{/if}</div>
				<div class="field"><label for="edit-surname">Apellido</label><input id="edit-surname" bind:value={apellido} required maxlength="100" aria-invalid={!!fields.apellido} />{#if fields.apellido}<small class="field-error">{fields.apellido}</small>{/if}</div>
				<div class="field span-two"><label for="edit-email">Correo electrónico</label><input id="edit-email" type="email" bind:value={correo} required maxlength="254" aria-invalid={!!fields.correo} />{#if fields.correo}<small class="field-error">{fields.correo}</small>{/if}</div>
				<fieldset class="role-selector span-two"><legend>Roles institucionales</legend><p>Al modificar esta selección, los roles elegidos reemplazarán los anteriores.</p><div class="role-options">{#each options as role}<label class="role-option" class:selected={selectedRoles.includes(role.codigo)}><input type="checkbox" value={role.codigo} bind:group={selectedRoles} /><span><strong>{role.nombre}</strong><small>{role.descripcion || role.codigo}</small></span></label>{/each}</div>{#if fields.rol_codigos}<small class="field-error">{fields.rol_codigos}</small>{/if}</fieldset>
				<div class="field"><label for="edit-password">Nueva contraseña</label><input id="edit-password" type="password" bind:value={password} minlength="8" maxlength="128" autocomplete="new-password" aria-invalid={!!fields.password} /><small class:field-error={!!fields.password}>{fields.password || 'Déjala vacía para conservar la actual.'}</small></div>
				<div class="field"><label for="edit-confirmation">Confirmar nueva contraseña</label><input id="edit-confirmation" type="password" bind:value={confirmation} maxlength="128" autocomplete="new-password" /></div>
			</div>
			<div class="form-actions"><button class="button primary" type="submit">{#if busy}<span class="spinner"></span> Guardando…{:else}<Icon name="check" size={18} /> Guardar cambios{/if}</button><button class="button secondary" type="button" onclick={onClose}>Cancelar</button></div>
		</fieldset>
	</form>
</Modal>
