<script>
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';

	let {
		filtros = $bindable({
			fecha_inicial: '',
			fecha_final: '',
			categoria_public_id: '',
			estado_incidencia_public_id: ''
		}),
		pageSize = $bindable(20),
		opciones = null,
		cargandoOpciones = false,
		errorOpciones = '',
		ocupado = false,
		onBuscar,
		onLimpiar,
		onPageSizeChange
	} = $props();

	let validacion = $state('');
	let categorias = $derived(opciones?.categorias ?? []);
	let estados = $derived(opciones?.estados ?? []);

	function buscar(event) {
		event.preventDefault();
		if (ocupado) return;
		if (!filtros.fecha_inicial || !filtros.fecha_final) {
			validacion = 'Selecciona la fecha inicial y la fecha final para realizar la consulta.';
			return;
		}
		if (filtros.fecha_inicial > filtros.fecha_final) {
			validacion = 'La fecha inicial no puede ser posterior a la fecha final.';
			return;
		}
		validacion = '';
		onBuscar();
	}

	function limpiar() {
		filtros = {
			fecha_inicial: '',
			fecha_final: '',
			categoria_public_id: '',
			estado_incidencia_public_id: ''
		};
		validacion = '';
		onLimpiar();
	}
</script>

<Alert message={errorOpciones} />
<form class="filters reportes-filters" onsubmit={buscar} novalidate>
	<div class="field">
		<label for="reportes-fecha-inicial">Fecha inicial <span aria-hidden="true">*</span></label>
		<input id="reportes-fecha-inicial" type="date" bind:value={filtros.fecha_inicial}
			aria-invalid={Boolean(validacion && !filtros.fecha_inicial)} disabled={ocupado} required />
	</div>
	<div class="field">
		<label for="reportes-fecha-final">Fecha final <span aria-hidden="true">*</span></label>
		<input id="reportes-fecha-final" type="date" bind:value={filtros.fecha_final}
			aria-invalid={Boolean(validacion && !filtros.fecha_final)} disabled={ocupado} required />
	</div>
	<div class="field">
		<label for="reportes-categoria">Categoría {#if cargandoOpciones}<span class="spinner spinner-inline" aria-label="Cargando opciones"></span>{/if}</label>
		<select id="reportes-categoria" bind:value={filtros.categoria_public_id}
			disabled={cargandoOpciones || ocupado} aria-busy={cargandoOpciones}>
			<option value="">Todas las categorías</option>
			{#if cargandoOpciones}
				<option value="" disabled>Cargando categorías…</option>
			{:else}
				{#each categorias as item (item.public_id)}<option value={item.public_id}>{item.nombre}</option>{/each}
			{/if}
		</select>
	</div>
	<div class="field">
		<label for="reportes-estado">Estado de incidencia {#if cargandoOpciones}<span class="spinner spinner-inline" aria-label="Cargando opciones"></span>{/if}</label>
		<select id="reportes-estado" bind:value={filtros.estado_incidencia_public_id}
			disabled={cargandoOpciones || ocupado} aria-busy={cargandoOpciones}>
			<option value="">Todos los estados</option>
			{#if cargandoOpciones}
				<option value="" disabled>Cargando estados…</option>
			{:else}
				{#each estados as item (item.public_id)}<option value={item.public_id}>{item.nombre}</option>{/each}
			{/if}
		</select>
	</div>
	<div class="field">
		<label for="reportes-page-size">Registros por página</label>
		<select id="reportes-page-size" class="page-size" bind:value={pageSize} disabled={ocupado}
			onchange={() => onPageSizeChange(Number(pageSize))}>
			<option value={10}>10</option>
			<option value={20}>20</option>
			<option value={50}>50</option>
			<option value={100}>100</option>
		</select>
	</div>
	<button class="button primary" type="submit" disabled={ocupado || cargandoOpciones}>
		<Icon name="search" size={17} /> Buscar
	</button>
	<button class="button secondary" type="button" disabled={ocupado} onclick={limpiar}>Limpiar filtros</button>
</form>
{#if validacion}<div class="reportes-validacion"><Alert message={validacion} /></div>{/if}
