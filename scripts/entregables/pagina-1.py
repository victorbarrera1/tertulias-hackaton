# Convierte docs/one-pager.md en docs/entregables/pagina-1.html (página 1 del PDF del one pager).
# Uso: python3 scripts/entregables/pagina-1.py
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
lines = (ROOT / 'docs/one-pager.md').read_text(encoding='utf-8').strip().split('\n')


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r'`([^`]+)`', r'<span class="pend">\1</span>', text)
    text = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', text)
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', text)


paras, current = [], []
for line in lines[1:]:
    if line.strip():
        current.append(line.strip())
    elif current:
        paras.append(' '.join(current))
        current = []
if current:
    paras.append(' '.join(current))

lead = paras[0]
cut = lead.index('Equipo «')
style = """
@page { size: A4; margin: 11mm 13mm; }
body { font-family: "Helvetica Neue", Arial, sans-serif; font-size: 10.3pt; line-height: 1.34; color: #142b20; margin: 0; }
h1 { font-size: 24pt; margin: 0 0 1.5mm; color: #17553a; letter-spacing: -0.02em; }
.tag { font-size: 11.6pt; line-height: 1.3; margin: 0 0 1.5mm; }
.meta { font-size: 9pt; color: #3d5a4b; border-bottom: 1.5pt solid #17553a; padding-bottom: 2mm; margin: 0 0 2.2mm; }
p { margin: 0 0 1.9mm; }
p strong:first-child { color: #17553a; }
.pend { background: #fff2c2; padding: 0 2px; }
"""
body = ''.join(f'<p>{inline(p)}</p>' for p in paras[1:])
page = (
    f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>One pager</title><style>{style}</style></head><body>'
    f'<h1>{html.escape(lines[0][2:])}</h1><p class="tag">{inline(lead[:cut].strip())}</p>'
    f'<p class="meta">{inline(lead[cut:].strip())}</p>{body}</body></html>\n'
)
(ROOT / 'docs/entregables/pagina-1.html').write_text(page, encoding='utf-8')
print('docs/entregables/pagina-1.html')
