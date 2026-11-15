"""Builds ../index.html (one self-contained file) from the files in this folder.

Usage:  python3 source/build.py      (Python 3.8+, no other dependencies)

After building, open ../sw.js and bump VERSION so installed copies update.
"""
import base64, pathlib
S = pathlib.Path(__file__).resolve().parent
V = S / 'vendor'
LIBS = ['pdf-lib.min.js', 'pdf.min.js', 'jszip.min.js', 'mammoth.browser.min.js',
        'html2canvas.min.js', 'xlsx.full.min.js', 'marked.min.js']

def read(p):
    t = p.read_text(encoding='utf-8')
    assert '</script' not in t.lower(), f'{p.name} contains </script'
    return t

head = ('<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-title" content="Papel">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n'
        '<script>window.PAPEL_WEB=true</script>')
fonts = ''.join(
    "@font-face{font-family:Poppins;font-style:normal;font-weight:%d;font-display:swap;"
    "src:url(data:font/woff2;base64,%s) format('woff2')}" % (w, base64.b64encode((V / 'fonts' / f'poppins-latin-{w}-normal.woff2').read_bytes()).decode())
    for w in (400, 500, 600, 700))

html = (S / 'template.html').read_text(encoding='utf-8')
html = html.replace('<!--HEAD-->', head)
html = html.replace('<!--LIBS-->', '\n'.join(f'<script>/* {n} */\n{read(V / n)}\n</script>' for n in LIBS))
html = html.replace('/*CSS*/', (S / 'styles.css').read_text(encoding='utf-8').replace('/*FONTS*/', fonts), 1)
html = html.replace('/*WORKER*/', read(V / 'pdf.worker.min.js'), 1)
html = html.replace('/*APP*/', read(S / 'app.js'), 1)
out = S.parent / 'index.html'
out.write_text(html, encoding='utf-8')
print(f'Wrote {out} ({out.stat().st_size / 1e6:.1f} MB)')
