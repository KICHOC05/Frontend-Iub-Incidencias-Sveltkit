<script>
	import { createUser, roles } from '#lib/services/index.js';
	import { initials } from '#lib/utils/format.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import UserRoles from '../common/UserRoles.svelte';
	let nombre = $state('');
	let apellido = $state('');
	let correo = $state('');
	let password = $state('');
	let confirmation = $state('');
	let selectedRoles = $state(['ESTUDIANTE']);
	let busy = $state(false);
	let error = $state('');
	let fields = $state({});
	let created = $state(null);
	let forbidden = $state(false);

	async function submit(event) {
		event.preventDefault();
		if (busy) return;
		error = ''; fields = {};
		if (!nombre.trim() || !apellido.trim()) { error = 'El nombre y el apellido no pueden estar vacíos.'; return; }
		if (!selectedRoles.length) { fields.rol_codigos = 'Selecciona al menos un rol.'; error = 'La cuenta necesita uno o más roles institucionales.'; return; }
		if (password.length < 8 || password.length > 128) { fields.password = 'La contraseña debe tener entre 8 y 128 caracteres.'; error = fields.password; return; }
		if (password !== confirmation) { fields.confirmation = 'Las contraseñas no coinciden.'; error = 'Confirma la misma contraseña en ambos campos.'; return; }
		busy = true;
		try {
			created = await createUser({ nombre, apellido, correo, password, rol_codigos: selectedRoles });
			password = ''; confirmation = '';
		} catch (exception) {
			error = exception.status === 403 ? 'Tu cuenta no tiene permiso para crear usuarios. Solicita esta operación al administrador.' : exception.message;
			fields = exception.fields || {};
			forbidden = exception.status === 403;
		} finally { busy = false; }
	}

	function resetForm() { nombre = ''; apellido = ''; correo = ''; password = ''; confirmation = ''; selectedRoles = ['ESTUDIANTE']; created = null; error = ''; fields = {}; forbidden = false; }
	function clearRoleError() {
		if (fields.rol_codigos) { fields = { ...fields, rol_codigos: undefined }; error = ''; }
	}
</script>

<a href="/usuarios" class="back-link"><Icon name="back" size={17} /> Volver a usuarios</a>
<PageHeader eyebrow="GESTIÓN DE USUARIOS" title="Crear una nueva cuenta" description="Agrega un integrante a la comunidad y asígnale uno o más roles institucionales." />

{#if created}
	<section class="panel creation-success"><div class="success-emblem"><Icon name="check" size={34} /></div><p class="eyebrow">REGISTRO COMPLETADO</p><h2>La cuenta está lista</h2><p>El usuario se creó correctamente en el sistema.</p><div class="created-user"><span class="avatar">{initials(created)}</span><div><strong>{created.nombre} {created.apellido}</strong><span>{created.correo}</span></div><UserRoles user={created} /></div><div class="form-actions"><a href="/usuarios" class="button primary">Ver usuarios <Icon /></a><button class="button secondary" onclick={resetForm}>Crear otra cuenta</button></div></section>
{:else}
	<div class="form-layout">
		<section class="panel form-panel" aria-labelledby="create-title">
			<div class="panel-heading"><div><h2 id="create-title">Datos del usuario</h2><p>Todos los campos son obligatorios.</p></div><span class="icon-box"><Icon name="user" size={24} /></span></div>
			<Alert message={error} />
			<form onsubmit={submit} method="POST">
				<fieldset disabled={busy || forbidden}>
					<div class="form-grid">
						<div class="field"><label for="create-name">Nombre</label><input id="create-name" name="nombre" bind:value={nombre} required maxlength="100" autocomplete="given-name" aria-invalid={!!fields.nombre} aria-describedby={fields.nombre ? 'name-error' : undefined} />{#if fields.nombre}<small id="name-error" class="field-error">{fields.nombre}</small>{/if}</div>
						<div class="field"><label for="create-surname">Apellido</label><input id="create-surname" name="apellido" bind:value={apellido} required maxlength="100" autocomplete="family-name" aria-invalid={!!fields.apellido} aria-describedby={fields.apellido ? 'surname-error' : undefined} />{#if fields.apellido}<small id="surname-error" class="field-error">{fields.apellido}</small>{/if}</div>
						<div class="field span-two"><label for="create-email">Correo electrónico</label><input id="create-email" name="correo" type="email" bind:value={correo} required autocomplete="email" aria-invalid={!!fields.correo} aria-describedby={fields.correo ? 'email-error' : undefined} />{#if fields.correo}<small id="email-error" class="field-error">{fields.correo}</small>{/if}</div>
						<fieldset class="role-selector span-two" aria-describedby="roles-help">
							<legend>Roles institucionales</legend><p id="roles-help">Selecciona uno o más roles para esta cuenta.</p>
							<div class="role-options">{#each roles as role}<label class="role-option" class:selected={selectedRoles.includes(role.codigo)}><input type="checkbox" name="rol_codigos" value={role.codigo} bind:group={selectedRoles} onchange={clearRoleError} aria-invalid={!!fields.rol_codigos} /><span><strong>{role.nombre}</strong><small>{role.descripcion}</small></span></label>{/each}</div>
							{#if fields.rol_codigos}<small class="field-error" role="alert">{fields.rol_codigos}</small>{/if}
						</fieldset>
						<div class="field"><label for="create-password">Contraseña</label><input id="create-password" name="password" type="password" bind:value={password} required minlength="8" maxlength="128" autocomplete="new-password" aria-invalid={!!fields.password} aria-describedby="password-help" /><small id="password-help" class:field-error={!!fields.password}>{fields.password || 'Entre 8 y 128 caracteres.'}</small></div>
						<div class="field"><label for="create-confirmation">Confirmar contraseña</label><input id="create-confirmation" name="confirmation" type="password" bind:value={confirmation} required minlength="8" maxlength="128" autocomplete="new-password" aria-invalid={!!fields.confirmation} aria-describedby={fields.confirmation ? 'confirmation-error' : undefined} />{#if fields.confirmation}<small id="confirmation-error" class="field-error">{fields.confirmation}</small>{/if}</div>
					</div>
					<div class="form-actions"><button class="button primary" type="submit">{#if busy}<span class="spinner"></span> Creando cuenta…{:else}<Icon name="plus" size={19} /> Crear usuario{/if}</button><a href="/usuarios" class="button secondary">Cancelar</a></div>
				</fieldset>
			</form>
		</section>
		<aside class="form-aside"><span class="icon-box"><Icon name="shield" size={26} /></span><h2>El acceso adecuado para cada persona</h2><p>Una cuenta puede tener varios roles. Sus permisos activos se combinan para determinar las operaciones disponibles.</p><ul class="role-explanations"><li><strong>Estudiante y docente</strong><span>Integrantes de la comunidad académica.</span></li><li><strong>Personal responsable</strong><span>Personal que atiende incidencias.</span></li><li><strong>Administrador</strong><span>Administración de cuentas institucionales.</span></li></ul><p class="form-aside-note">El acceso final depende de los permisos configurados en el sistema.</p></aside>
	</div>
{/if}
