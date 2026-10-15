"""Compose native SVG artwork and package browser-rendered exports; no image editing."""
from pathlib import Path
from xml.etree import ElementTree as ET
import struct
import zipfile

root = Path(__file__).resolve().parent
assets = root / 'assets'
svg = (assets / 'feedcode-lockup-dark.svg').read_text()
svg = svg.replace('<svg ', '<svg x="66" y="74" width="640" height="138" ', 1)
social = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<title>Feedcode — learn through practice</title>
<rect width="1200" height="630" fill="#0C1517"/>
<path d="M80 260H1120" stroke="#2B403B"/>
{svg}
<g fill="#F2F7F5" font-family="Helvetica Neue,Arial,sans-serif" font-size="52" font-weight="300" letter-spacing="-1.5">
<text x="80" y="362">Learn through practice.</text><text x="80" y="426">Progress through evidence.</text></g>
<g fill="#A8BDB5" font-family="Helvetica Neue,Arial,sans-serif" font-size="20"><text x="80" y="552">feedcode.me</text><text x="1120" y="552" text-anchor="end">by HunpeoLabs</text></g>
<path d="M990 440V382C990 359 1009 340 1032 340H1110M958 412H1078M1078 495L1136 400" fill="none" stroke="#65E7C2" stroke-width="3" stroke-linecap="round" opacity=".4"/>
</svg>'''
(assets / 'feedcode-social.svg').write_text(social)
touch = (assets / 'favicon.svg').read_text().replace('rx="10"', 'rx="0"')
(assets / 'apple-touch-icon.svg').write_text(touch)
for path in assets.glob('*.svg'):
    ET.fromstring(path.read_text())

def png_dimensions(path):
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError(f'Invalid PNG {path}')
    return struct.unpack('>II', data[16:24])

pngs = [assets / 'favicon-16.png', assets / 'favicon-32.png']
if all(p.exists() for p in pngs):
    entries = []
    payloads = []
    offset = 6 + 16 * len(pngs)
    for path in pngs:
        width, height = png_dimensions(path)
        payload = path.read_bytes()
        entries.append(struct.pack('<BBBBHHII', width, height, 0, 0, 1, 32, len(payload), offset))
        payloads.append(payload)
        offset += len(payload)
    (assets / 'favicon.ico').write_bytes(struct.pack('<HHH', 0, 1, len(pngs)) + b''.join(entries) + b''.join(payloads))
    with zipfile.ZipFile(root / 'feedcode-brand-kit-v1.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(assets.iterdir()):
            if path.is_file():
                archive.write(path, str(path.relative_to(root)))
        for name in ['brand-guide.md', 'brand-tokens.css', 'export-wordmarks.swift', 'build-assets.py', 'image-generation.md']:
            path = root / name
            if path.exists():
                archive.write(path, name)
    print('SVGs verified; ICO and asset ZIP generated')
else:
    print('SVG artwork generated. Render PNG exports in browser, then run again to package.')
