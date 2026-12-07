import { apiRequest } from './api.js';

/**
 * @typedef {import('../types/reportes.types.js').ReporteFiltros} ReporteFiltros
 * @typedef {import('../types/reportes.types.js').ReporteConsulta} ReporteConsulta
 * @typedef {import('../types/reportes.types.js').ReporteListaResponse} ReporteListaResponse
 * @typedef {import('../types/reportes.types.js').ReporteOpcionesResponse} ReporteOpcionesResponse
 * @typedef {import('../types/reportes.types.js').ReporteCorreoRequest} ReporteCorreoRequest
 * @typedef {import('../types/reportes.types.js').ReporteCorreoResponse} ReporteCorreoResponse
 * @typedef {import('../types/reportes.types.js').ReporteArchivo} ReporteArchivo
 */

const CLAVES_FILTRO = [
	'fecha_inicial', 'fecha_final', 'categoria_public_id', 'estado_incidencia_public_id',
	'prioridad_public_id', 'edificio_public_id', 'ubicacion_public_id',
	'reportado_por_public_id', 'folio'
];
const CLAVES_CONSULTA = [...CLAVES_FILTRO, 'page', 'page_size', 'orden', 'direccion'];

/** @param {Record<string, unknown>} source @param {string[]} keys */
function soloCampos(source, keys) {
	const result = {};
	for (const key of keys) {
		const value = source?.[key];
		if (value !== undefined && value !== null && value !== '') result[key] = value;
	}
	return result;
}

function timestamp() {
	const pad = (value) => String(value).padStart(2, '0');
	const now = new Date();
	return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

/**
 * @param {{ blob: Blob, fileName: string, totalRegistros: string | null }} archivo
 * @param {'pdf' | 'excel'} formato
 * @returns {ReporteArchivo}
 */
function conNombre(archivo, formato) {
	const extension = formato === 'excel' ? 'xlsx' : 'pdf';
	return {
		blob: archivo.blob,
		fileName: archivo.fileName || `reporte_incidencias_${timestamp()}.${extension}`,
		totalRegistros: archivo.totalRegistros
	};
}

/** @param {ReporteConsulta} consulta @param {AbortSignal} [signal] @returns {Promise<ReporteListaResponse>} */
export function obtenerIncidencias(consulta, signal) {
	return apiRequest('/api/v1/reportes/incidencias', {
		auth: true,
		query: soloCampos(consulta, CLAVES_CONSULTA),
		signal
	});
}

/** @param {AbortSignal} [signal] @returns {Promise<ReporteOpcionesResponse>} */
export function obtenerOpciones(signal) {
	return apiRequest('/api/v1/reportes/opciones', { auth: true, signal });
}

/** @param {ReporteFiltros} filtros @param {AbortSignal} [signal] @returns {Promise<ReporteArchivo>} */
export async function generarPDF(filtros, signal) {
	const archivo = await apiRequest('/api/v1/reportes/incidencias/pdf', {
		method: 'POST', auth: true, data: soloCampos(filtros, CLAVES_FILTRO), responseType: 'blob', signal
	});
	return conNombre(archivo, 'pdf');
}

/** @param {ReporteFiltros} filtros @param {AbortSignal} [signal] @returns {Promise<ReporteArchivo>} */
export async function generarExcel(filtros, signal) {
	const archivo = await apiRequest('/api/v1/reportes/incidencias/excel', {
		method: 'POST', auth: true, data: soloCampos(filtros, CLAVES_FILTRO), responseType: 'blob', signal
	});
	return conNombre(archivo, 'excel');
}

/** @param {ReporteCorreoRequest} datos @param {AbortSignal} [signal] @returns {Promise<ReporteCorreoResponse>} */
export function enviarCorreo(datos, signal) {
	return apiRequest('/api/v1/reportes/incidencias/enviar-correo', {
		method: 'POST',
		auth: true,
		data: {
			destinatario: String(datos.destinatario || '').trim(),
			asunto: String(datos.asunto || '').trim(),
			mensaje: String(datos.mensaje || '').trim(),
			formato: datos.formato,
			filtros: soloCampos(datos.filtros, CLAVES_FILTRO)
		},
		signal
	});
}

/** @param {ReporteArchivo} archivo */
export function descargarArchivo(archivo) {
	const url = URL.createObjectURL(archivo.blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = archivo.fileName;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
