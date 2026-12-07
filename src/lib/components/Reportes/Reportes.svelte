<script>
	import { onMount } from 'svelte';
	import { obtenerIncidencias, obtenerOpciones } from '#lib/services/reportes.service.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Icon from '../common/Icon.svelte';
	import FiltrosReportes from './FiltrosReportes.svelte';
	import TablaIncidencias from './TablaIncidencias.svelte';
	import AccionesExportacion from './AccionesExportacion.svelte';
	import EnviarReporteModal from './EnviarReporteModal.svelte';

	const opcionesVacias = { estados: [], categorias: [], prioridades: [], edificios: [], ubicaciones: [] };
	let opciones = $state(opcionesVacias);
	let cargandoOpciones = $state(true);
	let errorOpciones = $state('');
	let filtros = $state({
		fecha_inicial: '',
		fecha_final: '',
		categoria_public_id: '',
		estado_incidencia_public_id: ''
	});
	let pageSize = $state(20);
	let consulta = $state(null);
	let items = $state([]);
	let total = $state(0);
	let page = $state(1);
	let consultando = $state(false);
	let error = $state('');
	let modalAbierto = $state(false);

	let controller;
	let sequence = 0;
	let alive = true;

	function mensajeError(exception, accion) {
		if (exception?.status === 403) {
			return `Tu cuenta no tiene permisos suficientes para ${accion}.`;
		}
		return exception?.message || `No fue posible ${accion}. Inténtalo nuevamente.`;
	}

	onMount(() => {
		cargarOpciones();
		return () => { alive = false; sequence++; controller?.abort(); };
	});

	async function cargarOpciones() {
		try {
			const resultado = await obtenerOpciones();
			if (alive) opciones = resultado || opcionesVacias;
		} catch (exception) {
			if (alive) {
				opciones = opcionesVacias;
				errorOpciones = mensajeError(exception, 'cargar las opciones de los filtros');
			}
		} finally {
			if (alive) cargandoOpciones = false;
		}
	}

	async function load(nextPage) {
		if (!consulta) return;
		controller?.abort();
		controller = new AbortController();
		const actual = ++sequence;
		consultando = true;
		error = '';
		try {
			const resultado = await obtenerIncidencias(
				{ ...consulta, page: nextPage, page_size: pageSize },
				controller.signal
			);
			if (!alive || actual !== sequence) return;
			const ultima = Math.max(1, Math.ceil(resultado.total / pageSize));
			if (nextPage > ultima) {
				await load(ultima);
				return;
			}
			items = resultado.items || [];
			total = resultado.total;
			page = resultado.page;
		} catch (exception) {
			if (alive && actual === sequence) error = mensajeError(exception, 'consultar las incidencias');
		} finally {
			if (alive && actual === sequence) consultando = false;
		}
	}

	function buscar() {
		const aplicados = { fecha_inicial: filtros.fecha_inicial, fecha_final: filtros.fecha_final };
		if (filtros.categoria_public_id) aplicados.categoria_public_id = filtros.categoria_public_id;
		if (filtros.estado_incidencia_public_id) {
			aplicados.estado_incidencia_public_id = filtros.estado_incidencia_public_id;
		}
		consulta = aplicados;
		load(1);
	}

	function limpiar() {
		sequence++;
		controller?.abort();
		consulta = null;
		items = [];
		total = 0;
		page = 1;
		consultando = false;
		error = '';
	}

	function cambiarPageSize(nuevoTamano) {
		pageSize = nuevoTamano;
		if (consulta) load(1);
	}
</script>

<PageHeader
	eyebrow="ADMINISTRACIÓN / REPORTES"
	title="Reportes de incidencias"
	description="Consulta, filtra y genera reportes de las incidencias registradas en el sistema."
>
	<span class="reports-admin-chip"><Icon name="shield" size={16} /> Módulo administrativo</span>
</PageHeader>

<section class="panel reports-panel">
	<div class="panel-heading">
		<div><h2>Filtros de consulta</h2><p>Define el periodo y, si lo deseas, una categoría o un estado.</p></div>
	</div>
	<FiltrosReportes
		bind:filtros
		bind:pageSize
		{opciones}
		{cargandoOpciones}
		{errorOpciones}
		ocupado={consultando}
		onBuscar={buscar}
		onLimpiar={limpiar}
		onPageSizeChange={cambiarPageSize}
	/>
</section>

<AccionesExportacion filtros={consulta} onEnviarCorreo={() => modalAbierto = true} />

<section class="panel reports-panel">
	<div class="panel-heading">
		<div><h2>Incidencias encontradas</h2><p>Resultados de la consulta vigente.</p></div>
		{#if total}<span class="count-label">{total} registros</span>{/if}
	</div>
	<TablaIncidencias
		{items}
		busy={consultando}
		{error}
		{page}
		{pageSize}
		{total}
		onPageChange={load}
		onRetry={() => load(page)}
	/>
</section>

{#if modalAbierto && consulta}
	<EnviarReporteModal filtros={consulta} onClose={() => modalAbierto = false} />
{/if}
