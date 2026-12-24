from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
source = root / 'src/DameDast.Web/wwwroot/extension'
output = root / 'src/DameDast.Web/wwwroot/downloads/damdast-extension.zip'
output.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
    for path in sorted(source.rglob('*')):
        if path.is_file():
            relative = path.relative_to(source)
            if path.suffix in ('.css', '.html', '.js'):
                content = path.read_text().replace('../platform/shared/tokens.css', 'tokens.css').replace('../platform/shared/components.css', 'components.css').replace('../appearance.js', 'appearance.js').replace('../themes.js', 'themes.js').replace('../connected.css', 'connected.css')
                archive.writestr(str(relative), content)
            else:
                archive.write(path, relative)
    for name, canonical in {'connected.css': 'connected.css', 'tokens.css': 'platform/shared/tokens.css', 'components.css': 'platform/shared/components.css', 'appearance.js': 'appearance.js', 'themes.js': 'themes.js'}.items():
        archive.write(root / 'src/DameDast.Web/wwwroot' / canonical, name)
print(output)
