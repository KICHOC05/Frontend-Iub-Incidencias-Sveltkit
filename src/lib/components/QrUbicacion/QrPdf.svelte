<script>
	import { onMount } from 'svelte';
	import { PUBLIC_PORTAL_URL } from '$app/env/public';
	import Modal from '../common/Modal.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import { qrDestination, qrPdfData, qrPreview, createQrPdf, qrPdfFilename } from '#lib/services/qr_pdf.js';
	let { record, onClose } = $props();
	let bundle = $state(null), preview = $state(''), baseUrl = $state(''), busy = $state(true), error = $state('');
	let url = $derived.by(() => { try { return baseUrl ? qrDestination(record.public_id, baseUrl) : ''; } catch { return ''; } });
	let local = $derived.by(() => { try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseUrl).hostname); } catch { return false; } });
	$effect(() => {
		const target = url; let cancelled = false;
		preview = '';
		if (target) qrPreview(target).then((value) => { if (!cancelled) preview = value; }).catch(() => {});
		return () => { cancelled = true; };
	});
	onMount(() => { baseUrl = PUBLIC_PORTAL_URL || window.location.origin; refresh(); });
	async function refresh() {
		busy = true; error = '';
		try { bundle = await qrPdfData(record.public_id); preview = await qrPreview(qrDestination(record.public_id, baseUrl)); }
		catch (exception) { error = exception.message; }
		finally { busy = false; }
	}
	async function download() {
		busy = true; error = '';
		try {
			const target = qrDestination(record.public_id, baseUrl);
			bundle = await qrPdfData(record.public_id);
			const pdf = await createQrPdf(bundle, target);
			preview = await qrPreview(target);
			pdf.save(qrPdfFilename(bundle));
		} catch (exception) { error = exception.message; }
		finally { busy = false; }
	}
</script>

<Modal title="PDF del código QR" {busy} {onClose}>
	<Alert message={error} />
	{#if bundle}<div class="pdf-location"><span class="icon-box"><Icon name="pin" /></span><div><strong>{bundle.context.ubicacion_codigo} - {bundle.context.ubicacion_nombre}</strong><p>{bundle.context.edificio_nombre} · Piso {bundle.context.piso} · {bundle.context.tipo}</p></div></div>{/if}
	<div class="field"><label for="pdf-portal-url">Dirección del portal</label><input id="pdf-portal-url" type="url" bind:value={baseUrl} disabled={busy} placeholder="https://portal.institucion.edu.co" /><small>Usa la dirección del frontend accesible desde los celulares que escanearán el QR.</small>{#if baseUrl && !url}<small class="field-error">Usa sólo el origen HTTP(S), sin rutas, parámetros ni credenciales.</small>{/if}</div>
	{#if local}<p class="pdf-local-note">Esta dirección es local. El celular no podrá abrirla; para imprimir usa la dirección publicada del portal o una dirección de red accesible.</p>{/if}
	{#if preview}<img class="qr-preview" src={preview} alt="Vista previa del código QR de la ubicación" width="180" height="180" />{/if}
	<p class="mutation-description">Formato A4 con el logo de la IUB y los datos de ubicación. El escaneo conservará la ubicación y dirigirá al login. El formulario de incidencias y las fotos se añadirán después.</p>
	<div class="form-actions"><button class="button primary" disabled={busy || !bundle || !url} onclick={download}><Icon name="download" size={18} />{busy ? 'Preparando…' : 'Descargar PDF'}</button>{#if error}<button class="button secondary" disabled={busy} onclick={refresh}>Reintentar</button>{/if}<button class="button secondary" disabled={busy} onclick={onClose}>Cerrar</button></div>
</Modal>
