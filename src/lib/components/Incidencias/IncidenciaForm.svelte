<script>
    import { onMount, untrack } from 'svelte';
    import { session } from '#lib/stores/session.js';
    import { getUserRoles } from '#lib/utils/users.js';
    import { getIncidentOptions, createIncident, newIncidentRequestId } from '#lib/services/api_incidencias.js';
    import { clearIncidentLocation } from '#lib/stores/incident_location.js';
    import Alert from '../common/Alert.svelte';
    import Icon from '../common/Icon.svelte';
    let { context } = $props();
    const storageKey = untrack(() => `iub.incident-draft:${$session.user.public_id}:${context.qr_public_id}`);
    let titulo = $state(''), descripcion = $state(''), categoria = $state(''), prioridad = $state('');
    let options = $state(null), loading = $state(true), busy = $state(false), hydrated = $state(false);
    let error = $state(''), optionsError = $state(''), fields = $state({}), attempt = $state(null), receipt = $state(null);
    let available = $derived(options && options.categorias.length > 0 && options.prioridades.length > 0 && !optionsError);
    let admin = $derived(getUserRoles($session.user).some((role) => role.codigo === 'ADMINISTRADOR'));
    let alive = true;
    function persist() {
        try { sessionStorage.setItem(storageKey, JSON.stringify({ titulo, descripcion, categoria, prioridad, attempt, receipt })); } catch { /* El envio sigue disponible en memoria. */ }
    }
    onMount(() => {
        try {
            const draft = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
            if (draft) {
                titulo = typeof draft.titulo === 'string' ? draft.titulo : '';
                descripcion = typeof draft.descripcion === 'string' ? draft.descripcion : '';
                categoria = typeof draft.categoria === 'string' ? draft.categoria : '';
                prioridad = typeof draft.prioridad === 'string' ? draft.prioridad : '';
                if (draft.attempt?.qr_public_id === context.qr_public_id) attempt = draft.attempt;
                if (draft.receipt?.public_id && draft.receipt.qr_public_id === context.qr_public_id) receipt = draft.receipt;
            }
        } catch { /* Borrador ausente o no disponible. */ }
        hydrated = true;
        if (!receipt) loadOptions(); else loading = false;
        return () => { alive = false; };
    });
    $effect(() => { if (hydrated) persist(); });
    async function loadOptions() {
        loading = true; optionsError = '';
        try { const result = await getIncidentOptions(); if (alive) options = result; }
        catch (exception) { if (alive) optionsError = exception.message; }
        finally { if (alive) loading = false; }
    }
    async function submit(event) {
        event.preventDefault();
        if (busy || receipt) return;
        error = ''; fields = {};
        if (!attempt) {
            if (!titulo.trim() || !descripcion.trim() || !categoria || !prioridad) { error = 'Completa el título, la descripción, la categoría y la prioridad.'; return; }
            attempt = { solicitud_id: newIncidentRequestId(), qr_public_id: context.qr_public_id,
                categoria_public_id: categoria, prioridad_public_id: prioridad, titulo: titulo.trim(), descripcion: descripcion.trim() };
            persist();
        }
        busy = true;
        try {
            const result = await createIncident(attempt);
            if (alive) { receipt = result; error = ''; clearIncidentLocation(); persist(); }
        } catch (exception) {
            if (!alive) return;
            error = exception.message; fields = exception.fields || {};
            if ([403, 404, 410, 422].includes(exception.status)) attempt = null;
            persist();
        } finally { if (alive) busy = false; }
    }
    function another() {
        receipt = null; attempt = null; titulo = ''; descripcion = ''; categoria = ''; prioridad = ''; error = ''; fields = {};
        persist(); loadOptions();
    }
</script>

<section class="panel incident-form-panel" aria-labelledby="incident-form-title">
    <span class="icon-box"><Icon name={receipt ? 'check' : 'pin'} size={28} /></span>
    <p class="eyebrow">{receipt ? 'REPORTE RECIBIDO' : 'REPORTE DE INCIDENCIAS'}</p>
    {#if receipt}
        <h1 id="incident-form-title">Incidencia registrada</h1>
        <p>Conserva este folio para identificar tu reporte.</p><p class="incident-folio">{receipt.folio}</p>
        <dl class="catalog-details"><div><dt>Título</dt><dd>{receipt.titulo}</dd></div><div><dt>Estado inicial</dt><dd>{receipt.estado_incidencia_nombre}</dd></div><div><dt>Ubicación</dt><dd>{receipt.ubicacion_codigo} · {receipt.ubicacion_nombre}</dd></div><div><dt>Edificio</dt><dd>{receipt.edificio_nombre}</dd></div><div><dt>Categoría</dt><dd>{receipt.categoria_nombre}</dd></div><div><dt>Prioridad</dt><dd>{receipt.prioridad_nombre}</dd></div></dl>
        <div class="form-actions"><a class="button primary" href="/dashboard">Volver al dashboard</a>{#if admin}<a class="button secondary" href={`/incidencias/${receipt.public_id}`}>Consultar incidencia</a>{/if}<button class="button secondary" onclick={another}>Registrar otra incidencia aquí</button></div>
    {:else}
        <h1 id="incident-form-title">Registrar una incidencia</h1>
        <p class="muted">Describe lo ocurrido. La ubicación corresponde al QR escaneado.</p>
        <dl class="catalog-details incident-location"><div><dt>Edificio</dt><dd>{context.edificio_nombre}</dd></div><div><dt>Ubicación</dt><dd>{context.ubicacion_codigo} · {context.ubicacion_nombre}</dd></div><div><dt>Piso</dt><dd>{context.piso}</dd></div><div><dt>Tipo</dt><dd>{context.tipo}</dd></div></dl>
        {#if loading}<p role="status"><span class="spinner"></span> Cargando opciones…</p>{/if}
        <Alert message={optionsError} />
        {#if optionsError}<button class="button secondary" disabled={loading || busy} onclick={loadOptions}>Reintentar opciones</button>{/if}
        {#if options && !options.categorias.length}<Alert message="No hay categorías activas. Solicita al administrador que configure el catálogo." />{/if}
        {#if options && !options.prioridades.length}<Alert message="No hay prioridades activas. Solicita al administrador que configure el catálogo." />{/if}
        <Alert message={error} />
        {#if attempt && !busy}<p class="incident-retry-note">Hay un envío pendiente de confirmación. Reintenta con los mismos datos para recuperar su resultado sin duplicarlo.</p>{/if}
        <form onsubmit={submit}>
            <fieldset disabled={busy || !!attempt || loading || !available}>
                <div class="form-grid">
                    <div class="field span-two"><label for="incident-title">Título</label><input id="incident-title" bind:value={titulo} maxlength="160" required aria-invalid={!!fields.titulo} placeholder="Ej. Luminaria averiada en el laboratorio" />{#if fields.titulo}<small class="field-error">{fields.titulo}</small>{/if}</div>
                    <div class="field span-two"><label for="incident-description">Descripción</label><textarea id="incident-description" bind:value={descripcion} rows="6" required aria-invalid={!!fields.descripcion} placeholder="Explica qué ocurre y dónde se encuentra el problema."></textarea>{#if fields.descripcion}<small class="field-error">{fields.descripcion}</small>{/if}</div>
                    <div class="field"><label for="incident-category">Categoría</label><select id="incident-category" bind:value={categoria} required aria-invalid={!!fields.categoria_public_id}><option value="">Selecciona una categoría</option>{#each options?.categorias || [] as item}<option value={item.public_id}>{item.nombre}</option>{/each}</select>{#if fields.categoria_public_id}<small class="field-error">{fields.categoria_public_id}</small>{/if}</div>
                    <div class="field"><label for="incident-priority">Prioridad</label><select id="incident-priority" bind:value={prioridad} required aria-invalid={!!fields.prioridad_public_id}><option value="">Selecciona una prioridad</option>{#each options?.prioridades || [] as item}<option value={item.public_id}>{item.nombre}</option>{/each}</select>{#if fields.prioridad_public_id}<small class="field-error">{fields.prioridad_public_id}</small>{/if}</div>
                </div>
            </fieldset>
            <p class="mutation-description">{#if options}Estado inicial: {options.estado_inicial.nombre}.{' '}{/if}La carga de fotografías de evidencia está pendiente.</p>
            <div class="form-actions"><button class="button primary" type="submit" disabled={busy || (!attempt && (loading || !available))}>{busy ? 'Registrando…' : attempt ? 'Reintentar envío' : 'Registrar incidencia'}</button>{#if !attempt}<button class="button secondary" type="button" disabled={busy || loading} onclick={loadOptions}>Actualizar opciones</button>{/if}<a class="button secondary" href="/dashboard">Volver al dashboard</a></div>
        </form>
    {/if}
</section>
