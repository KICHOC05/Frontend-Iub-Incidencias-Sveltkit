import logoUrl from '#lib/assets/logo-iub.png';
import { qrUbicacionApi, getQrContext } from './api_catalogos.js';

export function qrDestination(id, origin) {
	const url = new URL(origin);
	if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash || url.search || url.pathname !== '/') throw new Error('Usa la dirección raíz HTTP(S) del frontend, sin rutas, credenciales ni parámetros.');
	return new URL(`/reportar/${encodeURIComponent(id)}`, url.origin).href;
}

export async function qrPdfData(id) {
	const [qr, context] = await Promise.all([qrUbicacionApi.get(id), getQrContext(id)]);
	if (!qr.vigente) throw new Error('Este QR ya no está vigente. Actualiza el listado antes de generar el PDF.');
	return { qr, context };
}

export async function qrPreview(url) {
	const { default: QRCode } = await import('qrcode');
	return QRCode.toDataURL(url, { width: 600, margin: 4, errorCorrectionLevel: 'M' });
}

/** PDF A4 de una pagina. El QR es vectorial y nunca contiene tokens de sesion. */
export async function createQrPdf(bundle, url) {
	const [{ jsPDF }, { default: QRCode }] = await Promise.all([import('jspdf'), import('qrcode')]);
	const image = await new Promise((resolve, reject) => { const element = new Image(); element.onload = () => resolve(element); element.onerror = () => reject(new Error('No se pudo cargar el logo institucional.')); element.src = logoUrl; });
	const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
	const navy = [28, 36, 59], muted = [96, 108, 128], yellow = [255, 227, 52];
	const { context, qr } = bundle;
	const clean = (value) => String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/[\u2010-\u2015]/g, '-').trim();
	const write = (text, x, y, size = 11, color = navy, style = 'normal', options = {}) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color); doc.text(text, x, y, options); };
	const lines = (value, width, size) => { doc.setFont('helvetica', 'normal'); doc.setFontSize(size); return doc.splitTextToSize(clean(value), width); };
	const imageSize = (maxW, maxH) => { const scale = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight); return [image.naturalWidth * scale, image.naturalHeight * scale]; };
	doc.setProperties({ title: `QR - ${clean(context.ubicacion_codigo)}`, subject: 'Identificación de ubicación del campus', author: 'IUB - Portal de incidencias' });
	doc.setFillColor(...navy); doc.roundedRect(14, 14, 182, 39, 3, 3, 'F');
	doc.setFillColor(...yellow); doc.rect(14, 51, 182, 2, 'F');
	doc.setFillColor(255, 255, 255); doc.roundedRect(21, 20, 29, 27, 2, 2, 'F');
	const [lw, lh] = imageSize(25, 23); doc.addImage(image, 'PNG', 23 + (25 - lw) / 2, 22 + (23 - lh) / 2, lw, lh);
	write('INSTITUCIÓN UNIVERSITARIA', 58, 28, 12, [255, 255, 255], 'bold');
	write('DE BARRANQUILLA', 58, 35, 12, [255, 255, 255], 'bold');
	write('IUB INCIDENCIAS  |  IDENTIFICACIÓN DEL CAMPUS', 58, 43, 8, [215, 223, 239]);
	write('TU CAMPUS, MÁS CONECTADO.', 105, 69, 9, muted, 'bold', { align: 'center' });
	write('Identifica tu ubicación', 105, 81, 25, navy, 'bold', { align: 'center' });
	write('Escanea el código QR e inicia sesión con tu cuenta institucional.', 105, 90, 10, muted, 'normal', { align: 'center' });
	const building = lines(context.edificio_nombre, 164, 11);
	const location = lines(`${context.ubicacion_codigo} - ${context.ubicacion_nombre}`, 164, 14);
	const label = lines(qr.etiqueta, 164, 9);
	const floor = lines(context.piso, 45, 10), type = lines(context.tipo, 107, 10);
	const cardHeight = 37 + building.length * 4.4 + location.length * 5.5 + Math.max(floor.length, type.length) * 4 + label.length * 3.5;
	doc.setFillColor(245, 247, 251); doc.setDrawColor(225, 230, 238); doc.roundedRect(14, 99, 182, cardHeight, 3, 3, 'FD');
	let y = 108;
	write('EDIFICIO', 23, y, 7, muted, 'bold'); y += 5;
	write(building, 23, y, 11, navy, 'normal', { lineHeightFactor: 1.13 }); y += building.length * 4.4 + 4;
	write(location, 23, y, 14, navy, 'bold', { lineHeightFactor: 1.12 }); y += location.length * 5.5 + 5;
	write('PISO', 23, y, 7, muted, 'bold'); write('TIPO DE UBICACIÓN', 75, y, 7, muted, 'bold'); y += 5;
	write(floor, 23, y, 10); write(type, 75, y, 10); y += Math.max(floor.length, type.length) * 4 + 4;
	write(label, 23, y, 9, muted, 'normal', { lineHeightFactor: 1.1 });
	const top = 99 + cardHeight + 7;
	const size = Math.min(89, 265 - top - 11);
	if (size < 50) throw new Error('La información de esta ubicación es demasiado extensa para el formato. Reduce la etiqueta o el nombre antes de imprimir.');
	const matrix = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
	const quiet = 4, module = size / (matrix.size + quiet * 2), left = (210 - size) / 2;
	doc.setFillColor(255, 255, 255); doc.rect(left, top, size, size, 'F'); doc.setFillColor(0, 0, 0);
	for (let row = 0; row < matrix.size; row++) for (let col = 0; col < matrix.size; col++) if (matrix.data[row * matrix.size + col]) doc.rect(left + (col + quiet) * module, top + (row + quiet) * module, module, module, 'F');
	const end = top + size;
	write('01  ESCANEA EL QR          02  INICIA SESIÓN', 105, end + 6, 9, navy, 'bold', { align: 'center' });
	write(qr.vence_en ? `Vigente hasta: ${new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota' }).format(new Date(qr.vence_en))}` : 'Sin fecha de vencimiento', 105, end + 12, 8, muted, 'normal', { align: 'center' });
	doc.setDrawColor(224, 229, 236); doc.line(14, 278, 196, 278);
	const urlLines = lines(url, 163, 7);
	write(urlLines, 23, 284, 7, muted, 'normal', { lineHeightFactor: 1.1 });
	doc.link(23, 280, 163, Math.max(7, urlLines.length * 3), { url });
	write('IUB', 14, 285, 9, navy, 'bold');
	return doc;
}

export function qrPdfFilename(bundle) {
	const slug = bundle.context.ubicacion_codigo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]/gi, '-').slice(0, 40);
	return `IUB-QR-${slug}-${bundle.qr.public_id.slice(0, 8)}.pdf`;
}
