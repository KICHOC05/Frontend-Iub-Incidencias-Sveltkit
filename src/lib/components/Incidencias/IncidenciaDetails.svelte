<script>
    import { formatDate } from '#lib/utils/format.js';
    let { record } = $props();
</script>
<article class="panel incident-detail">
    <p class="eyebrow">CONSULTA ADMINISTRATIVA</p><h1>{record.titulo}</h1><p class="incident-folio">{record.folio}</p>
    <dl class="catalog-details">
        <div><dt>Estado de avance</dt><dd>{record.estado_incidencia_nombre}</dd></div>
        <div><dt>Registro activo</dt><dd>{record.estado ? 'Sí' : 'No'}</dd></div>
        <div><dt>Estado final</dt><dd>{record.es_final ? 'Sí' : 'No'}</dd></div>
        <div><dt>Prioridad</dt><dd>{record.prioridad_nombre} · Nivel {record.prioridad_nivel}</dd></div>
        <div><dt>Categoría</dt><dd>{record.categoria_nombre}</dd></div>
        <div><dt>Reportado por</dt><dd>{record.reportado_por_nombre}<br />{record.reportado_por_correo}</dd></div>
        <div><dt>Edificio</dt><dd>{record.edificio_nombre}</dd></div>
        <div><dt>Ubicación</dt><dd>{record.ubicacion_codigo} · {record.ubicacion_nombre}</dd></div>
        <div><dt>Piso y tipo</dt><dd>{record.piso} · {record.tipo}</dd></div>
        <div><dt>Origen</dt><dd>{record.qr_public_id ? 'Código QR de ubicación' : 'Sin QR'}</dd></div>
        <div><dt>Registrada</dt><dd>{formatDate(record.creado)}</dd></div>
        <div><dt>Actualizada</dt><dd>{formatDate(record.actualizado)}</dd></div>
        <div><dt>Resuelta</dt><dd>{record.resuelta_en ? formatDate(record.resuelta_en) : 'Pendiente'}</dd></div>
    </dl>
    <section class="incident-description"><h2>Descripción</h2><p>{record.descripcion}</p></section>
    <p class="mutation-description">La carga de fotografías de evidencia está pendiente.</p>
</article>
