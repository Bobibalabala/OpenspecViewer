import asyncio
import json
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Query
from starlette.responses import StreamingResponse
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

from storage import load_projects

router = APIRouter()

# Track active watchers: project_id -> { observer, queue }
_active_watchers: dict[str, dict] = {}


class ChangeHandler(FileSystemEventHandler):
    def __init__(self, queue: asyncio.Queue, base_path: str):
        self.queue = queue
        self.base_path = Path(base_path)

    def _make_event(self, event_type: str, src_path: str) -> dict:
        try:
            rel = str(Path(src_path).relative_to(self.base_path))
        except ValueError:
            rel = src_path
        return {"event": event_type, "path": src_path, "relativePath": rel}

    def on_modified(self, event):
        if not event.is_directory:
            self.queue.put_nowait(self._make_event("modified", event.src_path))

    def on_created(self, event):
        self.queue.put_nowait(self._make_event("created", event.src_path))

    def on_deleted(self, event):
        self.queue.put_nowait(self._make_event("deleted", event.src_path))


def _start_watcher(effective_path: str, queue: asyncio.Queue):
    observer = Observer()
    handler = ChangeHandler(queue, effective_path)
    observer.schedule(handler, effective_path, recursive=True)
    observer.start()
    return observer


def _stop_watcher(project_id: str):
    entry = _active_watchers.pop(project_id, None)
    if entry:
        entry["observer"].stop()
        entry["observer"].join()


@router.get("/projects/{project_id}/watch")
async def watch_project(project_id: str):
    projects = load_projects()
    project = next((p for p in projects if p["id"] == project_id), None)
    if not project:
        return StreamingResponse(
            iter([f"data: {json.dumps({'error': 'Project not found'})}\n\n"]),
            media_type="text/event-stream",
        )

    effective_path = project.get("effective_path", project.get("path", ""))
    if not Path(effective_path).exists():
        return StreamingResponse(
            iter([f"data: {json.dumps({'error': 'Path not found'})}\n\n"]),
            media_type="text/event-stream",
        )

    queue: asyncio.Queue = asyncio.Queue()

    # Stop existing watcher for this project
    _stop_watcher(project_id)

    # Start new watcher
    observer = _start_watcher(effective_path, queue)
    _active_watchers[project_id] = {"observer": observer, "queue": queue}

    async def event_stream():
        try:
            # Send initial connected event
            yield f"data: {json.dumps({'event': 'connected'})}\n\n"

            while True:
                try:
                    data = await asyncio.wait_for(queue.get(), timeout=30)
                    yield f"data: {json.dumps(data)}\n\n"
                except asyncio.TimeoutError:
                    # Send heartbeat
                    yield f": heartbeat\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            _stop_watcher(project_id)

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )
