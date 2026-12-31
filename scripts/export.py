"""Package a reviewed static demo directory with a loopback launch command."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


def assets(root):
    required = ('index.html', 'player/index.js', 'player/style.css')
    for name in required:
        if not (root / name).is_file():
            raise ValueError(f'Missing {name} in {root}')
    for path in sorted(root.rglob('*')):
        relative = path.relative_to(root)
        if path.is_symlink():
            raise ValueError(f'Remove symlink before export: {relative}')
        if any(part.startswith('.') or part in ('node_modules', '__pycache__') for part in relative.parts):
            raise ValueError(f'Use a clean static directory without {relative}')
        if path.is_dir():
            continue
        if not path.is_file() or path.suffix.lower() in {'.key', '.pem', '.env', '.zip', '.p12'} or '\\' in str(relative):
            raise ValueError(f'Unexpected asset: {relative}')
        if relative.as_posix() != 'test.html' and not path.name.endswith(('.d.ts', '.map')):
            yield path, relative.as_posix()


def export(root, output):
    root = root.resolve()
    if output.resolve().is_relative_to(root):
        raise ValueError('Write the ZIP outside the demo directory')
    files = list(assets(root))
    with ZipFile(output, 'x', compression=ZIP_DEFLATED) as archive:
        archive.writestr('START.txt', 'Extract this folder. From the folder containing START.txt, run:\n'
                         'python3 -m http.server 8746 --bind 127.0.0.1 --directory site\n'
                         'Open http://127.0.0.1:8746/ in your browser. Press Ctrl+C to stop.\n')
        for path, name in files:
            archive.write(path, f'site/{name}')
    print(f'{output}: {len(files)} assets')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', nargs='?', type=Path, default=Path('web'))
    parser.add_argument('output', nargs='?', type=Path, default=Path('walkthrough.zip'))
    args = parser.parse_args()
    try:
        export(args.root, args.output)
    except (ValueError, OSError) as error:
        parser.error(str(error))
