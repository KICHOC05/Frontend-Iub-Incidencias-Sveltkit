<script>
	import Alert from '../common/Alert.svelte';
	import LoadingState from '../common/LoadingState.svelte';
	import Pagination from '../common/Pagination.svelte';
	import { formatDate } from '#lib/utils/format.js';

	let {
		items = [],
		busy = false,
		error = '',
		page = 1,
		pageSize = 20,
		total = 0,
		onPageChange,
		onRetry
	} = $props();
</script>

<div class="table-region">
	{#if error}
		<div class="table-feedback">
			<Alert message={error} />
			<button class="button secondary compact" type="button" onclick={onRetry}>Reintentar consulta</button>
		</div>
	{:else if busy && !items.length}
		<LoadingState message="Consultando incidencias…" />
	{:else if !items.length}
		<div class="empty-state">
			<h3>No hay incidencias para mostrar</h3>
			<p>Selecciona un periodo y ajusta los filtros para consultar nuevamente.</p>
		</div>
	{:else}
		<div class="table-scroll">
			<table class="reports-table">
				<caption class="sr-only">Incidencias del reporte</caption>
				<thead>
					<tr>
						<th>Folio</th><th>Incidencia</th><th>Categoría</th><th>Estado</th>
						<th>Prioridad</th><th>Ubicación</th><th>Fecha de registro</th><th>Reportado por</th>
					</tr>
				</thead>
				<tbody>
					{#each items as item (item.folio)}
						<tr>
							<td><strong>{item.folio}</strong></td>
							<td>
								<strong>{item.titulo}</strong>
								<span class="reports-description">{item.descripcion}</span>
							</td>
							<td>{item.categoria}</td>
							<td><span class="role-label">{item.estado}</span></td>
							<td>{item.prioridad}</td>
							<td>
								{item.edificio}
								<span class="catalog-code">{item.ubicacion} · Piso {item.piso} · {item.tipo}</span>
							</td>
							<td>{formatDate(item.fecha_registro)}</td>
							<td>
								{item.reportado_por}
								<span class="catalog-code">{item.reportado_por_correo}</span>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
{#if total > 0 && !error}
	<Pagination {page} {pageSize} {total} {busy} noun="incidencias" onPageChange={onPageChange} />
{/if}
