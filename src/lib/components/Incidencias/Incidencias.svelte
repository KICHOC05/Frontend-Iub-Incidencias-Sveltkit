<script>
    import { onMount } from 'svelte';
    import { listIncidents } from '#lib/services/api_incidencias.js';
    import { allRecords, categoriasIncidenciaApi, prioridadesApi, estadosIncidenciaApi } from '#lib/services/api_catalogos.js';
    import { formatDate } from '#lib/utils/format.js';
    import PageHeader from '../common/PageHeader.svelte';
    import Alert from '../common/Alert.svelte';
    import Pagination from '../common/Pagination.svelte';
    import StatusBadge from '../common/StatusBadge.svelte';
    import LoadingState from '../common/LoadingState.svelte';
    let items = $state([]), total = $state(0), currentPage = $state(1), busy = $state(true), error = $state(''), optionError = $state('');
    let search = $state(''), estado = $state(''), categoria = $state(''), prioridad = $state(''), avance = $state(''), desde = $state(''), hasta = $state('');
    let categories = $state([]), priorities = $state([]), statuses = $state([]);
    let filters = {}, controller, sequence = 0, alive = true;
    onMount(() => { load(1); loadOptions(); return () => { alive = false; sequence++; controller?.abort(); }; });
    async function loadOptions() {
        const results = await Promise.allSettled([allRecords(categoriasIncidenciaApi), allRecords(prioridadesApi), allRecords(estadosIncidenciaApi)]);
        if (!alive) return;
        categories = results[0].status === 'fulfilled' ? results[0].value : [];
        priorities = results[1].status === 'fulfilled' ? results[1].value : [];
        statuses = results[2].status === 'fulfilled' ? results[2].value : [];
        optionError = results.some((result) => result.status === 'rejected') ? 'No se pudieron cargar todos los filtros de catálogo. Puedes consultar o buscar por texto.' : '';
    }
    async function load(page) {
        controller?.abort(); controller = new AbortController(); const request = ++sequence;
        busy = true; error = '';
        try {
            const result = await listIncidents({ ...filters, page, page_size: 20 }, controller.signal);
            if (!alive || request !== sequence) return;
            const last = Math.max(1, Math.ceil(result.total / 20));
            if (page > last) { await load(last); return; }
            items = result.items; total = result.total; currentPage = result.page;
        } catch (exception) { if (alive && request === sequence) error = exception.message; }
        finally { if (alive && request === sequence) busy = false; }
    }
    function apply(event) {
        event.preventDefault();
        if (desde && hasta && desde > hasta) { error = 'La fecha inicial no puede ser posterior a la fecha final.'; return; }
        filters = { search: search.trim(), estado, categoria_public_id: categoria, prioridad_public_id: prioridad, estado_incidencia_public_id: avance, fecha_desde: desde, fecha_hasta: hasta };
        load(1);
    }
    function clear() { search = ''; estado = ''; categoria = ''; prioridad = ''; avance = ''; desde = ''; hasta = ''; filters = {}; load(1); }
</script>
<PageHeader eyebrow="ADMINISTRACIÓN DE INCIDENCIAS" title="Incidencias" description="Consulta los reportes de estudiantes y docentes y revisa su ubicación, prioridad y estado." />
<Alert message={optionError} />
<section class="panel incident-list">
    <form class="filters incident-filters" onsubmit={apply}>
        <div class="field search-field"><label for="incident-search">Buscar incidencia</label><input id="incident-search" bind:value={search} maxlength="100" placeholder="Folio, título, correo o ubicación" /></div>
        <div class="field"><label for="incident-filter-state">Registro</label><select id="incident-filter-state" bind:value={estado}><option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select></div>
        <div class="field"><label for="incident-filter-category">Categoría</label><select id="incident-filter-category" bind:value={categoria}><option value="">Todas</option>{#each categories as item}<option value={item.public_id}>{item.nombre}{item.estado ? '' : ' (inactiva)'}</option>{/each}</select></div>
        <div class="field"><label for="incident-filter-priority">Prioridad</label><select id="incident-filter-priority" bind:value={prioridad}><option value="">Todas</option>{#each priorities as item}<option value={item.public_id}>{item.nombre}{item.estado ? '' : ' (inactiva)'}</option>{/each}</select></div>
        <div class="field"><label for="incident-filter-workflow">Estado de avance</label><select id="incident-filter-workflow" bind:value={avance}><option value="">Todos</option>{#each statuses as item}<option value={item.public_id}>{item.nombre}{item.estado ? '' : ' (inactivo)'}</option>{/each}</select></div>
        <div class="field"><label for="incident-from">Desde</label><input id="incident-from" type="date" bind:value={desde} /></div>
        <div class="field"><label for="incident-until">Hasta</label><input id="incident-until" type="date" bind:value={hasta} /></div>
        <button class="button primary" disabled={busy} type="submit">Buscar</button><button class="button secondary" disabled={busy} type="button" onclick={clear}>Limpiar</button>
    </form>
    {#if error}<div class="table-feedback"><Alert message={error} /><button class="button secondary" onclick={() => load(currentPage)}>Reintentar consulta</button></div>
    {:else if busy}<LoadingState message="Cargando incidencias…" />
    {:else if !items.length}<div class="empty-state"><h2>No hay incidencias para mostrar</h2><p>Modifica los filtros o espera nuevos reportes.</p></div>
    {:else}<div class="table-scroll"><table><caption class="sr-only">Incidencias registradas</caption><thead><tr><th>Reporte</th><th>Ubicación</th><th>Reportado por</th><th>Prioridad</th><th>Estado de avance</th><th>Registro</th><th>Consulta</th></tr></thead>
        <tbody>{#each items as item (item.public_id)}<tr>
            <td><strong>{item.titulo}</strong><small class="catalog-code">{item.folio}</small><small class="catalog-code">{formatDate(item.creado)}</small></td>
            <td>{item.ubicacion_codigo} · {item.ubicacion_nombre}<small class="catalog-code">{item.edificio_nombre}</small></td>
            <td>{item.reportado_por_nombre}<small class="catalog-code">{item.reportado_por_correo}</small></td>
            <td>{item.prioridad_nombre}<small class="catalog-code">{item.categoria_nombre}</small></td><td>{item.estado_incidencia_nombre}</td>
            <td><StatusBadge active={item.estado} /></td>
            <td><a class="button secondary compact" href={`/incidencias/${item.public_id}`} aria-label={`Ver incidencia ${item.folio}`}>Detalle</a></td>
        </tr>{/each}</tbody></table></div>{/if}
    {#if !busy && !error}<Pagination page={currentPage} {total} {busy} noun="incidencias" onPageChange={load} />{/if}
</section>
