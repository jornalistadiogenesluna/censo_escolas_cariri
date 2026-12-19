#!/usr/bin/env python3
"""
Builds the self-contained single-file HTML version, mirrors public/ to docs/,
and packages the GitHub Pages deployment folder into atlas-educacao-cariri.zip.
"""

import shutil
import zipfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = BASE_DIR / "public"
STANDALONE_DIR = BASE_DIR / "standalone"
STANDALONE_HTML = STANDALONE_DIR / "atlas-educacao-cariri-standalone.html"
ZIP_OUT = BASE_DIR.parent / "atlas-educacao-cariri.zip"
ROOT_HTML_COPY = BASE_DIR.parent / "atlas-educacao-cariri-standalone.html"


def build_standalone():
    STANDALONE_DIR.mkdir(parents=True, exist_ok=True)
    html = (PUBLIC_DIR / "index.html").read_text(encoding="utf-8")
    tokens_css = (PUBLIC_DIR / "css" / "tokens.css").read_text(encoding="utf-8")
    css = (PUBLIC_DIR / "css" / "styles.css").read_text(encoding="utf-8")
    geojson_str = (PUBLIC_DIR / "data" / "cariri_municipios_wgs84.geojson").read_text(encoding="utf-8")
    data_str = (PUBLIC_DIR / "data" / "cariri_fluxo_dados.json").read_text(encoding="utf-8")

    # Safely escape closing script tags inside JSON
    geojson_safe = geojson_str.replace("</", "<\\/")
    data_safe = data_str.replace("</", "<\\/")

    js_files = ["map.js", "charts.js", "app.js"]
    js_bundle = "\n\n".join(
        f"// --- {name} ---\n" + (PUBLIC_DIR / "js" / name).read_text(encoding="utf-8")
        for name in js_files
    )

    # Inline CSS (tokens + styles)
    import re
    html = re.sub(
        r'<link rel="stylesheet" href="css/tokens\.css[^"]*"\s*/?>\s*',
        "",
        html,
    )
    html = re.sub(
        r'<link rel="stylesheet" href="css/styles\.css[^"]*"\s*/?>',
        lambda _: f"<style>\n{tokens_css}\n\n{css}\n</style>",
        html,
    )

    # Replace external app scripts with embedded data + bundled JS
    scripts_block = (
        '  <script src="js/map.js"></script>\n'
        '  <script src="js/charts.js"></script>\n'
        '  <script src="js/app.js"></script>'
    )
    assert scripts_block in html, "Could not locate script block in index.html!"

    # Allow inline scripts in standalone single-file HTML only
    assert "script-src 'self';" in html, "Could not locate strict script-src directive in index.html!"
    html = html.replace(
        "script-src 'self';",
        "script-src 'self' 'unsafe-inline';",
        1,
    )

    inline_scripts = (
        f'  <script type="application/json" id="atlas-geojson-data">\n'
        f"{geojson_safe}\n"
        f"  </script>\n"
        f'  <script type="application/json" id="atlas-payload-data">\n'
        f"{data_safe}\n"
        f"  </script>\n"
        f"  <script>\n{js_bundle}\n  </script>"
    )
    html = html.replace(scripts_block, inline_scripts)

    STANDALONE_HTML.write_text(html, encoding="utf-8")
    shutil.copy2(STANDALONE_HTML, ROOT_HTML_COPY)
    print(f"[HTML] Built standalone HTML: {STANDALONE_HTML} ({STANDALONE_HTML.stat().st_size / 1024:.1f} KB)")
    print(f"[HTML] Copied to workspace root: {ROOT_HTML_COPY}")


def sync_docs():
    docs_dir = BASE_DIR / "docs"
    if docs_dir.exists():
        shutil.rmtree(docs_dir)
    shutil.copytree(PUBLIC_DIR, docs_dir)
    print(f"[DOCS] Mirrored {PUBLIC_DIR.name}/ -> {docs_dir.name}/ for GitHub Pages /docs compatibility")


def build_zip():
    if ZIP_OUT.exists():
        ZIP_OUT.unlink()

    files_added = 0
    with zipfile.ZipFile(ZIP_OUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for path in sorted(BASE_DIR.rglob("*")):
            if path.is_dir():
                continue
            if (
                "__pycache__" in path.parts
                or ".firebase" in path.parts
                or "data_copy" in path.parts
                or path.name in {"firebase.json", ".firebaserc"}
                or path.suffix == ".pyc"
            ):
                continue
            arcname = Path(BASE_DIR.name) / path.relative_to(BASE_DIR)
            zf.write(path, arcname.as_posix())
            files_added += 1

    print(f"[ZIP] Packaged {files_added} files into {ZIP_OUT} ({ZIP_OUT.stat().st_size / 1024:.1f} KB)")
    with zipfile.ZipFile(ZIP_OUT, "r") as zf:
        for info in zf.infolist():
            print(f"  - {info.filename} ({info.file_size / 1024:.1f} KB -> {info.compress_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build_standalone()
    sync_docs()
    build_zip()
    print("[DONE] Release artifacts ready.")
