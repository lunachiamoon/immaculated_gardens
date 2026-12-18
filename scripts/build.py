#!/usr/bin/env python3
"""Build the static site and the portable, self-contained HTML copy."""
import base64
import shutil
from pathlib import Path

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + (root / 'styles.css').read_text() + '\n</style>')
html = html.replace('<script src="app.js"></script>', '<script>\n' + (root / 'app.js').read_text() + '\n</script>')
output = root / 'dist'
output.mkdir(exist_ok=True)
(output / 'index.html').write_text(html)
portable = html
image_assets = {'garden-study.webp': 'image/webp', 'saul-urias.webp': 'image/webp'}
portfolio_types = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
                   '.webp': 'image/webp', '.avif': 'image/avif'}
for path in sorted((root / 'portfolio').glob('*')):
    if path.is_file() and path.suffix.lower() in portfolio_types:
        image_assets[path.relative_to(root).as_posix()] = portfolio_types[path.suffix.lower()]
for image_name, mime in image_assets.items():
    destination = output / image_name
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / image_name, destination)
    image = base64.b64encode((root / image_name).read_bytes()).decode('ascii')
    portable = portable.replace(f'src="{image_name}"', f'src="data:{mime};base64,' + image + '"')
(root / 'immaculate-gardens-saul.html').write_text(portable)
print('Built dist/ and immaculate-gardens-saul.html')
