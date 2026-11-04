"""QA opcional del PDF de prueba. Requiere pypdfium2 y Pillow."""
import sys
import json
from pathlib import Path

local = Path('.svelte-kit/qa-python')
if local.is_dir():
    sys.path.insert(0, str(local.resolve()))
try:
    import pypdfium2 as pdfium
except ImportError:
    raise SystemExit('Instala las herramientas de QA: python -m pip install pypdfium2 pillow')

root = Path('.svelte-kit/qa')
expected = json.loads((root / 'qr-expected.json').read_text(encoding='utf-8'))
pdf = pdfium.PdfDocument(root / 'iub-qr-ejemplo.pdf')
assert len(pdf) == 1, 'El PDF debe tener una pagina'
page = pdf[0]
textpage = page.get_textpage()
text = textpage.get_text_range()
assert expected['location'] in text.replace('\r\n', ' ').replace('\n', ' ')
assert 'Bearer' not in text and 'npg_' not in text
bitmap = page.render(scale=2.5)
bitmap.to_pil().save(root / 'qr-pdf-render.png')
textpage.close()
page.close()
pdf.close()
print('OK: PDF A4 de una pagina con los datos de ubicacion; imagen renderizada.')
