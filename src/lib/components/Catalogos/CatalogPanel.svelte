<script>
	import { onMount, untrack } from 'svelte';
	import { allRecords, edificiosApi } from '#lib/services/api_catalogos.js';
	import { getProfile } from '#lib/services/api_auth.js';
	import { session } from '#lib/stores/session.js';
	import { getUserRoles } from '#lib/utils/users.js';
	import { catalogParents, parentLabel } from '#lib/utils/catalogs.js';
	import PageHeader from '../common/PageHeader.svelte';
	import Alert from '../common/Alert.svelte';
	import Icon from '../common/Icon.svelte';
	import Modal from '../common/Modal.svelte';
	import Pagination from '../common/Pagination.svelte';
	import StatusBadge from '../common/StatusBadge.svelte';
	import LoadingState from '../common/LoadingState.svelte';
	import CatalogForm from './CatalogForm.svelte';
	import QrPdf from '../QrUbicacion/QrPdf.svelte';
	import { formatDate } from '#lib/utils/format.js';
	let { config, readOnly = false } = $props();
	let previousReadOnly = untrack(() => readOnly);
	let items = $state([]), total = $state(0), currentPage = $state(1);
	let search = $state(''), estado = $state(''), parentFilters = $state({});
	let filters = { search: '', estado: '' };
	let busy = $state(true), actionBusy = $state(false);
	let error = $state(''), actionError = $state(''), notice = $state('');
	let parents = $state({}), choices = $state({}), editorOpen = $state(false), editing = $state(null);
	let detail = $state(null), deactivating = $state(null), pdfRecord = $state(null);
	let controller, sequence = 0, alive = true;
	let parentDefs = $derived(catalogParents(config));
	let columns = $derived(parentDefs.filter((parent) => !parent.hideColumn));
	const titleFor = (record) => config.recordTitle ? config.recordTitle(record) : record.nombre || record.etiqueta;
	const codeFor = (record) => config.recordCode ? config.recordCode(record) : record.codigo || record.public_id;
	const parentValue = (parent, record) => record[parent.recordKey] || record.edificio_nombre || record.ubicacion_nombre;
	onMount(() => { alive = true; load(1); loadParents(); return () => { alive = false; sequence++; controller?.abort(); }; });
	$effect(() => {
		if (readOnly !== previousReadOnly) {
			previousReadOnly = readOnly; editorOpen = false; deactivating = null;
			filters = {}; search = ''; estado = ''; parentFilters = {}; load(1);
		}
	});
	async function loadParents() {
		if (!parentDefs.length) return;
		try {
			const result = await Promise.all(parentDefs.map(async (parent) => [parent.key, await allRecords(parent.api)]));
			if (alive) parents = Object.fromEntries(result);
		}
		catch (exception) { if (alive) actionError = exception.message; }
	}
	async function refreshAccess() {
		if (!config.refreshSession) return true;
		const token = $session.token;
		try {
			const user = await getProfile();
			if ($session.token !== token) return false;
			session.update((value) => ({ ...value, user, error: '' }));
			return getUserRoles(user).some((role) => role.codigo === 'ADMINISTRADOR');
		} catch (exception) {
			if ($session.token === token) session.update((value) => ({ ...value, user: null, error: exception.message }));
			return false;
		}
	}
	async function load(page) {
		controller?.abort(); controller = new AbortController(); const id = ++sequence;
		busy = true; error = '';
		try {
			const result = await config.api.list({ ...filters, ...(readOnly ? { estado: true } : {}), page, page_size: 20 }, controller.signal);
			if (!alive || id !== sequence) return;
			const last = Math.max(1, Math.ceil(result.total / 20));
			if (page > last) { await load(last); return; }
			items = result.items; total = result.total; currentPage = result.page;
		} catch (exception) { if (alive && id === sequence) { error = exception.status === 403 ? 'Tu cuenta no tiene los permisos administrativos necesarios.' : exception.message; if (exception.status === 403) await refreshAccess(); } }
		finally { if (alive && id === sequence) busy = false; }
	}
	function apply(event) { event.preventDefault(); filters = { search: search.trim(), estado, ...parentFilters }; load(1); }
	async function openEditor(record = null) {
		if (readOnly) return;
		actionBusy = true; actionError = ''; notice = '';
		try {
			const fresh = record ? await config.api.get(record.public_id) : null;
			const entries = await Promise.all(parentDefs.map(async (parent) => [parent.key, (await allRecords(parent.api)).filter((item) => item.estado)]));
			const options = Object.fromEntries(entries);
			if (config.key === 'qr') { const activeBuildings = new Set((await allRecords(edificiosApi)).filter((item) => item.estado).map((item) => item.public_id)); options.ubicacion_public_id = options.ubicacion_public_id.filter((item) => activeBuildings.has(item.edificio_public_id)); }
			if (!alive) return;
			editing = fresh; choices = options; editorOpen = true;
		} catch (exception) { actionError = exception.message; }
		finally { actionBusy = false; }
	}
	async function showDetail(record) {
		actionBusy = true; actionError = '';
		try { const result = await config.api.get(record.public_id); if (alive) detail = result; }
		catch (exception) { actionError = exception.message; } finally { actionBusy = false; }
	}
	async function saved() { editorOpen = false; notice = 'El registro se guardó correctamente.'; if (await refreshAccess() && alive) { load(currentPage); loadParents(); } }
	async function deactivate() {
		if (actionBusy || readOnly) return;
		actionBusy = true; actionError = '';
		try { await config.api.deactivate(deactivating.public_id); deactivating = null; notice = 'El registro fue dado de baja.'; if (await refreshAccess() && alive) { load(currentPage); loadParents(); } }
		catch (exception) { actionError = exception.message; } finally { actionBusy = false; }
	}
</script>

<PageHeader eyebrow={config.eyebrow || 'ADMINISTRACIÓN DEL CAMPUS'} title={config.title} description={(readOnly ? config.readDescription : config.description) || 'Organiza los espacios de la institución y sus puntos de identificación.'}>{#if !readOnly}<button class="button primary" disabled={actionBusy} onclick={() => openEditor()}><Icon name="plus" />{config.create}</button>{/if}</PageHeader>
<Alert kind="success" message={notice} />{#if !deactivating}<Alert message={actionError} />{/if}
<section class="panel catalog-panel">
	<form class="filters catalog-filters" onsubmit={apply}>
		<div class="field search-field"><label for="catalog-search">Buscar</label><input id="catalog-search" bind:value={search} maxlength="100" placeholder={config.searchPlaceholder || 'Código, nombre o etiqueta'} /></div>
		{#if !readOnly}<div class="field"><label for="catalog-state">Estado</label><select id="catalog-state" bind:value={estado}><option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select></div>{/if}
		{#each parentDefs as parent}<div class="field"><label for={`catalog-filter-${parent.key}`}>{parent.label}</label><select id={`catalog-filter-${parent.key}`} bind:value={parentFilters[parent.key]}><option value="">Todos</option>{#each parents[parent.key] || [] as item}<option value={item.public_id}>{parentLabel(parent, item)}{item.estado ? '' : ' (inactivo)'}</option>{/each}</select></div>{/each}
		<button class="button primary" disabled={busy} type="submit">Buscar</button><button class="button secondary" disabled={busy} type="button" onclick={() => { search = ''; estado = ''; parentFilters = {}; filters = {}; load(1); loadParents(); }}>Limpiar</button>
	</form>
	{#if error}<div class="table-feedback"><Alert message={error} /><button class="button secondary" onclick={() => load(currentPage)}>Reintentar</button></div>
	{:else if busy}<LoadingState message="Cargando registros…" />
	{:else if !items.length}<div class="empty-state"><span class="icon-box"><Icon name={config.icon} size={28} /></span><h2>No hay registros para mostrar</h2><p>{readOnly ? 'No hay opciones activas con estos filtros.' : 'Crea un registro o cambia los filtros.'}</p></div>
	{:else}
		<div class="table-scroll"><table><caption class="sr-only">{config.title}</caption>
			<thead><tr><th>Registro</th>{#each columns as parent}<th>{parent.label}</th>{/each}{#each config.extraColumns || [] as column}<th>{column.label}</th>{/each}{#if config.permissions && !config.hidePermissionSummary}<th>Permisos</th>{/if}<th>Estado</th>{#if config.key === 'qr'}<th>Vigencia</th>{/if}<th>Acciones</th></tr></thead>
			<tbody>{#each items as item (item.public_id)}<tr>
				<td><strong>{titleFor(item)}</strong><small class="catalog-code">{codeFor(item)}</small></td>
				{#each columns as parent}<td>{parentValue(parent, item)}</td>{/each}
				{#each config.extraColumns || [] as column}<td>{typeof item[column.key] === 'boolean' ? item[column.key] ? 'Sí' : 'No' : item[column.key]}</td>{/each}
				{#if config.permissions && !config.hidePermissionSummary}<td><div class="permission-summary">{#each config.permissions as field}<span class="badge" class:success={item[field.key]} class:neutral={!item[field.key]}>{field.label}: {item[field.key] ? 'Sí' : 'No'}</span>{/each}</div></td>{/if}
				<td><StatusBadge active={item.estado} /></td>
				{#if config.key === 'qr'}<td><StatusBadge active={item.vigente} activeLabel="Vigente" inactiveLabel="No vigente" /><small class="catalog-code">{item.vence_en ? formatDate(item.vence_en) : 'Sin vencimiento'}</small></td>{/if}
				<td><div class="catalog-actions">
					<button class="button secondary compact" disabled={actionBusy} aria-label={`Ver ${titleFor(item)}`} onclick={() => showDetail(item)}>Detalle</button>
					{#if !readOnly}
					<button class="button secondary compact" disabled={actionBusy} aria-label={`Editar ${titleFor(item)}`} onclick={() => openEditor(item)}>Editar</button>
					{#if config.key === 'qr'}<button class="button primary compact" disabled={!item.vigente || actionBusy} aria-label={`Generar PDF ${titleFor(item)}`} onclick={() => pdfRecord = item}><Icon name="download" size={15} />PDF</button>{/if}
					<button class="button danger-outline compact" disabled={!item.estado || actionBusy} aria-label={`Dar de baja ${titleFor(item)}`} onclick={() => { actionError = ''; deactivating = item; }}>Dar de baja</button>
					{/if}
				</div></td>
			</tr>{/each}</tbody>
		</table></div>
	{/if}
	{#if !busy && !error}<Pagination page={currentPage} {total} {busy} onPageChange={load} />{/if}
</section>
{#if editorOpen && !readOnly}<CatalogForm {config} record={editing} {choices} onClose={() => editorOpen = false} onSaved={saved} />{/if}
{#if deactivating && !readOnly}<Modal title={`Dar de baja ${config.singular}`} busy={actionBusy} onClose={() => { deactivating = null; actionError = ''; }}><p class="mutation-description">¿Deseas dar de baja <strong>{titleFor(deactivating)}</strong>? {config.deactivateMessage || 'Los datos se conservarán. Los QR de espacios inactivos dejarán de estar vigentes.'}</p><Alert message={actionError} /><div class="form-actions"><button class="button danger" disabled={actionBusy} onclick={deactivate}>{actionBusy ? 'Procesando…' : 'Confirmar baja'}</button><button class="button secondary" disabled={actionBusy} onclick={() => deactivating = null}>Cancelar</button></div></Modal>{/if}
{#if detail}<Modal title={`Detalle de ${config.singular}`} onClose={() => detail = null}><dl class="catalog-details">{#each Object.entries(detail) as [key, value]}<div><dt>{config.fields.find((field) => field.key === key)?.label || config.extraColumns?.find((column) => column.key === key)?.label || ({ public_id: 'Identificador', nombre: 'Nombre', codigo: 'Código', piso: 'Piso', tipo: 'Tipo', estado: 'Activo', etiqueta: 'Etiqueta', vence_en: 'Vencimiento', vigente: 'Vigente', edificio_nombre: 'Edificio', ubicacion_nombre: 'Ubicación', edificio_public_id: 'Identificador del edificio', ubicacion_public_id: 'Identificador de ubicación', creado_por_public_id: 'Identificador del creador', creado: 'Creado', actualizado: 'Actualizado', usuario_public_id: 'Identificador del usuario', usuario_correo: 'Correo del usuario', rol_public_id: 'Identificador del rol', rol_codigo: 'Código del rol', rol_nombre: 'Rol', modulo_public_id: 'Identificador del módulo', modulo_codigo: 'Código del módulo', modulo_nombre: 'Módulo', puede_leer: 'Leer', puede_crear: 'Crear', puede_editar: 'Editar', puede_eliminar: 'Eliminar' })[key] || key}</dt><dd>{typeof value === 'boolean' ? value ? 'Sí' : 'No' : value ?? 'Sin vencimiento'}</dd></div>{/each}</dl></Modal>{/if}
{#if pdfRecord}<QrPdf record={pdfRecord} onClose={() => pdfRecord = null} />{/if}
