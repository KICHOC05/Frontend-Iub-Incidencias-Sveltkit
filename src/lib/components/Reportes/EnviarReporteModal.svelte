<script>
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import Modal from '../common/Modal.svelte';
	import { enviarCorreo } from '#lib/services/reportes.service.js';

	let { filtros, onClose } = $props();

	let destinatario = $state('');
	let asunto = $state('Reporte de incidencias');
	let mensaje = $state('Se adjunta el reporte solicitado.');
	let formato = $state('pdf');
	let busy = $state(false);
	let error = $state('');
	let exito = $state('');

	const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

	function mensajeError(exception) {
		if (exception?.status === 403) return 'Tu cuenta no tiene permisos suficientes para enviar reportes.';
		return exception?.message || 'No fue posible enviar el correo. Inténtalo nuevamente.';
	}

	async function enviar(event) {
		event.preventDefault();
		if (busy) return;
		if (!emailValido.test(destinatario.trim())) {
			error = 'Ingresa un correo electrónico válido.';
			return;
		}
		if (!asunto.trim()) { error = 'El asunto es obligatorio.'; return; }
		if (!mensaje.trim()) { error = 'El mensaje es obligatorio.'; return; }
		busy = true;
		error = '';
		exito = '';
		try {
			const respuesta = await enviarCorreo({
				destinatario: destinatario.trim(),
				asunto: asunto.trim(),
				mensaje: mensaje.trim(),
				formato,
				filtros
			});
			exito = `${respuesta.mensaje} · ${respuesta.total_registros} registros · ${respuesta.nombre_archivo}`;
		} catch (exception) {
			error = mensajeError(exception);
		} finally {
			busy = false;
		}
	}
</script>

<Modal title="Enviar reporte por correo" {busy} {onClose}>
	{#if exito}
		<Alert message={exito} kind="success" />
		<div class="form-actions">
			<button class="button primary" type="button" onclick={onClose}>Cerrar</button>
		</div>
	{:else}
		<form class="reports-mail-form" onsubmit={enviar} novalidate>
			<Alert message={error} />
			<div class="field">
				<label for="reportes-destinatario">Destinatario <span aria-hidden="true">*</span></label>
				<input id="reportes-destinatario" type="email" autocomplete="email" maxlength="254"
					placeholder="destino@example.com" bind:value={destinatario} disabled={busy} required />
			</div>
			<div class="field">
				<label for="reportes-asunto">Asunto <span aria-hidden="true">*</span></label>
				<input id="reportes-asunto" type="text" maxlength="150" bind:value={asunto} disabled={busy} required />
			</div>
			<div class="field">
				<label for="reportes-mensaje">Mensaje <span aria-hidden="true">*</span></label>
				<textarea id="reportes-mensaje" maxlength="2000" rows="4" bind:value={mensaje} disabled={busy}></textarea>
			</div>
			<div class="field">
				<label for="reportes-formato">Formato del adjunto</label>
				<select id="reportes-formato" bind:value={formato} disabled={busy}>
					<option value="pdf">PDF</option>
					<option value="excel">Excel</option>
				</select>
			</div>
			<p class="reports-hint">Se adjuntará el reporte de las fechas y filtros de la consulta actual.</p>
			<div class="form-actions">
				<button class="button primary" type="submit" disabled={busy}>
					{#if busy}<span class="spinner" aria-hidden="true"></span>{:else}<Icon name="mail" size={17} />{/if}
					Enviar reporte
				</button>
				<button class="button secondary" type="button" disabled={busy} onclick={onClose}>Cancelar</button>
			</div>
		</form>
	{/if}
</Modal>
