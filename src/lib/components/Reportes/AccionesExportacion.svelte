<script>
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import { generarPDF, generarExcel, descargarArchivo } from '#lib/services/reportes.service.js';

	let { filtros = null, onEnviarCorreo } = $props();

	let ocupado = $state('');
	let aviso = $state({ kind: '', message: '' });

	function mensajeError(error) {
		if (error?.status === 403) return 'Tu cuenta no tiene permisos suficientes para generar reportes.';
		return error?.message || 'No fue posible completar la operación. Inténtalo nuevamente.';
	}

	async function exportar(formato) {
		if (ocupado || !filtros) return;
		ocupado = formato;
		aviso = { kind: '', message: '' };
		try {
			const archivo = formato === 'pdf' ? await generarPDF(filtros) : await generarExcel(filtros);
			descargarArchivo(archivo);
			const etiqueta = formato === 'pdf' ? 'PDF' : 'Excel';
			aviso = { kind: 'success', message: `Reporte ${etiqueta} generado correctamente: ${archivo.fileName}` };
		} catch (error) {
			aviso = { kind: 'error', message: mensajeError(error) };
		} finally {
			ocupado = '';
		}
	}
</script>

<section class="panel reports-panel reports-actions">
	<div class="panel-heading">
		<div>
			<h2>Generar reportes</h2>
			<p>Los archivos se generan en el servidor con los filtros de la consulta vigente.</p>
		</div>
	</div>
	<div class="reports-actions-body">
		<div class="reports-action-buttons">
			<button class="button primary" type="button" disabled={!filtros || Boolean(ocupado)}
				onclick={() => exportar('pdf')}>
				{#if ocupado === 'pdf'}<span class="spinner" aria-hidden="true"></span>{:else}<Icon name="download" size={17} />{/if}
				Exportar PDF
			</button>
			<button class="button primary" type="button" disabled={!filtros || Boolean(ocupado)}
				onclick={() => exportar('excel')}>
				{#if ocupado === 'excel'}<span class="spinner" aria-hidden="true"></span>{:else}<Icon name="download" size={17} />{/if}
				Exportar Excel
			</button>
			<button class="button secondary" type="button" disabled={!filtros || Boolean(ocupado)}
				onclick={onEnviarCorreo}><Icon name="mail" size={17} /> Enviar por correo</button>
		</div>
		{#if !filtros}
			<p class="reports-hint">Realiza una consulta con fechas válidas para habilitar la generación de reportes.</p>
		{/if}
		{#if aviso.message}<Alert message={aviso.message} kind={aviso.kind} />{/if}
	</div>
</section>
