/**
 * Contratos del módulo de reportes tomados de app/models/reporte.py del backend.
 * El proyecto usa JavaScript con checkJS (jsconfig.json), por eso los tipos se
 * definen con JSDoc en lugar de introducir TypeScript en un módulo aislado.
 */

/**
 * @typedef {'pdf' | 'excel'} ReporteFormato
 */

/**
 * @typedef {object} ReporteFiltros
 * @property {string} fecha_inicial Formato YYYY-MM-DD. Obligatoria.
 * @property {string} fecha_final Formato YYYY-MM-DD. Obligatoria.
 * @property {string} [categoria_public_id]
 * @property {string} [estado_incidencia_public_id]
 * @property {string} [prioridad_public_id]
 * @property {string} [edificio_public_id]
 * @property {string} [ubicacion_public_id]
 * @property {string} [reportado_por_public_id]
 * @property {string} [folio]
 */

/**
 * @typedef {ReporteFiltros & {
 *   page: number,
 *   page_size: number,
 *   orden?: 'creado' | 'folio' | 'estado' | 'prioridad' | 'categoria' | 'edificio',
 *   direccion?: 'asc' | 'desc'
 * }} ReporteConsulta
 */

/**
 * @typedef {object} ReporteIncidencia
 * @property {string} folio
 * @property {string} titulo
 * @property {string} descripcion
 * @property {string} fecha_registro
 * @property {string} categoria
 * @property {string} estado
 * @property {string} prioridad
 * @property {string} edificio
 * @property {string} ubicacion
 * @property {string} piso
 * @property {string} tipo
 * @property {string} reportado_por
 * @property {string} reportado_por_correo
 */

/**
 * @typedef {object} ReporteConteo
 * @property {string} nombre
 * @property {number} total
 */

/**
 * @typedef {object} ReporteResumen
 * @property {number} total
 * @property {ReporteConteo[]} por_estado
 * @property {ReporteConteo[]} por_categoria
 * @property {ReporteConteo[]} por_prioridad
 */

/**
 * @typedef {object} ReporteListaResponse
 * @property {ReporteIncidencia[]} items
 * @property {number} total
 * @property {number} page
 * @property {number} page_size
 * @property {ReporteResumen} resumen
 */

/**
 * @typedef {object} ReporteOpcion
 * @property {string} public_id
 * @property {string} codigo
 * @property {string} nombre
 * @property {number | null} [nivel]
 * @property {string | null} [edificio_nombre]
 */

/**
 * @typedef {object} ReporteOpcionesResponse
 * @property {ReporteOpcion[]} estados
 * @property {ReporteOpcion[]} categorias
 * @property {ReporteOpcion[]} prioridades
 * @property {ReporteOpcion[]} edificios
 * @property {ReporteOpcion[]} ubicaciones
 */

/**
 * @typedef {object} ReporteCorreoRequest
 * @property {string} destinatario
 * @property {string} asunto
 * @property {string} mensaje
 * @property {ReporteFormato} formato
 * @property {ReporteFiltros} filtros
 */

/**
 * @typedef {object} ReporteCorreoResponse
 * @property {string} mensaje
 * @property {string} destinatario
 * @property {ReporteFormato} formato
 * @property {number} total_registros
 * @property {string} nombre_archivo
 */

/**
 * @typedef {object} ReporteArchivo
 * @property {Blob} blob
 * @property {string} fileName
 * @property {string | null} totalRegistros
 */

export {};
