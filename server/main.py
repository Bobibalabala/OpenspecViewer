import sys
import os
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from api.projects import router as projects_router
from api.files import router as files_router
from api.translate import router as translate_router
from api.settings import router as settings_router
from watcher import router as watcher_router
from logger import LOG_FILE, LOG_DIR

PROD = "--prod" in sys.argv or os.environ.get("OPENSPEC_PROD", "") == "1"


def _find_dist_dir() -> Path | None:
    """Find the frontend dist directory across different installation modes."""
    # 1. Environment variable override
    env_path = os.environ.get("OPENSPEC_VIEWER_DIST")
    if env_path:
        p = Path(env_path)
        if p.is_dir():
            return p

    # 2. PyInstaller bundle
    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            p = Path(meipass) / "dist"
            if p.is_dir():
                return p

    # 3. Development: dist/ at project root
    dev_dist = Path(__file__).resolve().parent.parent / "dist"
    if dev_dist.is_dir():
        return dev_dist

    # 4. pip install: dist/ inside server package
    pkg_inner = Path(__file__).resolve().parent / "dist"
    if pkg_inner.is_dir():
        return pkg_inner

    # 5. pip install: dist/ next to server/ in site-packages
    pkg_dist = Path(__file__).resolve().parent.parent / "openspec_viewer_dist"
    if pkg_dist.is_dir():
        return pkg_dist

    return None


app = FastAPI(title="OpenSpec Viewer")

if not PROD:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(projects_router, prefix="/api")
app.include_router(files_router, prefix="/api")
app.include_router(translate_router, prefix="/api")
app.include_router(settings_router, prefix="/api")
app.include_router(watcher_router, prefix="/api")


@app.get("/api/logs")
async def get_logs(lines: int = 200):
    """Return recent log entries."""
    if not LOG_FILE.exists():
        return {"logs": ""}
    try:
        content = LOG_FILE.read_text()
        all_lines = content.strip().split("\n")
        recent = all_lines[-lines:] if len(all_lines) > lines else all_lines
        return {"logs": "\n".join(recent)}
    except Exception:
        return {"logs": ""}


def _setup_static():
    dist_dir = _find_dist_dir()
    if dist_dir and dist_dir.is_dir():
        assets = dist_dir / "assets"
        if assets.is_dir():
            app.mount("/assets", StaticFiles(directory=assets), name="assets")

        @app.get("/{full_path:path}")
        async def serve_spa(full_path: str = ""):
            file_path = dist_dir / full_path
            if file_path.is_file():
                return FileResponse(file_path)
            return FileResponse(dist_dir / "index.html")
    else:
        print("WARNING: dist directory not found. Run 'npm run build' first.")


def main():
    """Entry point for pip install and PyInstaller."""
    if PROD:
        _setup_static()
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8765,
        reload=False,
    )


if __name__ == "__main__":
    if PROD:
        _setup_static()
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8765,
        reload=not PROD,
    )
