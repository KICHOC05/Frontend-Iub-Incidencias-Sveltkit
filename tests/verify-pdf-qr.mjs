// Ejecutar tras renderizar el PDF descargado: no consulta servicios externos.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
const image = PNG.sync.read(fs.readFileSync(process.argv[2] || '.svelte-kit/qa/qr-pdf-render.png'));
const expected = JSON.parse(fs.readFileSync('.svelte-kit/qa/qr-expected.json', 'utf8'));
const decoded = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);
assert.ok(decoded, 'El QR de la pagina PDF debe poder leerse');
assert.equal(decoded.data, expected.url, 'El QR debe contener exactamente la URL de escaneo');
assert.ok(!decoded.data.includes('Bearer') && !decoded.data.includes('access_token'));
console.log('OK: QR del PDF legible, destino correcto y sin tokens.');
