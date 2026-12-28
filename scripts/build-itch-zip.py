import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(ROOT, 'dist')
OUT_ZIP = os.path.join(DIST_DIR, 'cairnbound-web-demo.zip')

EXCLUDE_DIRS = {'.git', '.github', '.vercel', 'dist', 'scripts', 'node_modules', '__pycache__'}
EXCLUDE_EXTS = {'.md', '.py', '.pyc'}
EXCLUDE_FILES = {'.gitignore', '.vercelignore', 'package.json', 'package-lock.json'}


def build_zip():
    os.makedirs(DIST_DIR, exist_ok=True)
    count = 0
    with zipfile.ZipFile(OUT_ZIP, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for dirpath, dirnames, filenames in os.walk(ROOT):
            dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
            for fn in sorted(filenames):
                if fn in EXCLUDE_FILES:
                    continue
                _, ext = os.path.splitext(fn)
                if ext.lower() in EXCLUDE_EXTS:
                    continue
                full_path = os.path.join(dirpath, fn)
                rel_path = os.path.relpath(full_path, ROOT).replace('\\', '/')
                zf.write(full_path, rel_path)
                count += 1
    size_mb = os.path.getsize(OUT_ZIP) / (1024.0 * 1024.0)
    print(f'ITCH_ZIP_OK {OUT_ZIP} ({count} files, {size_mb:.2f} MB)')


if __name__ == '__main__':
    build_zip()
