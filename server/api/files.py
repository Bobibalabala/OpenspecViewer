import os
import re
from pathlib import Path
from fastapi import APIRouter, HTTPException, Query
from storage import load_projects

router = APIRouter()


def _get_effective_path(project_id: str) -> Path:
    projects = load_projects()
    for p in projects:
        if p["id"] == project_id:
            return Path(p["effective_path"])
    raise HTTPException(404, "Project not found")


def _read_yaml_meta(change_path: Path) -> dict:
    yaml_file = change_path / ".openspec.yaml"
    if yaml_file.exists():
        text = yaml_file.read_text()
        schema_m = re.search(r"^schema:\s*(.+)$", text, re.M)
        created_m = re.search(r"^created:\s*(.+)$", text, re.M)
        return {
            "schema": schema_m.group(1).strip() if schema_m else None,
            "date": created_m.group(1).strip() if created_m else None,
        }
    return {}


def _list_change(change_path: Path) -> dict:
    meta = _read_yaml_meta(change_path)
    files = []
    for fname in ("proposal.md", "design.md", "tasks.md"):
        if (change_path / fname).exists():
            files.append(fname)
    specs = []
    specs_dir = change_path / "specs"
    if specs_dir.is_dir():
        specs = sorted(
            d.name for d in specs_dir.iterdir() if d.is_dir()
        )
    return {**meta, "files": files, "specs": specs}


@router.get("/projects/{project_id}/tree")
def get_tree(project_id: str):
    base = _get_effective_path(project_id)

    tree = {"activeChanges": [], "archivedChanges": [], "specs": []}

    changes_dir = base / "changes"
    if changes_dir.is_dir():
        archive_dir = changes_dir / "archive"
        for entry in sorted(changes_dir.iterdir()):
            if not entry.is_dir():
                continue
            if entry.name == "archive":
                if archive_dir.is_dir():
                    for ae in sorted(archive_dir.iterdir()):
                        if ae.is_dir():
                            info = _list_change(ae)
                            info["name"] = ae.name
                            info["isArchived"] = True
                            tree["archivedChanges"].append(info)
            else:
                info = _list_change(entry)
                info["name"] = entry.name
                info["isArchived"] = False
                tree["activeChanges"].append(info)

    specs_dir = base / "specs"
    if specs_dir.is_dir():
        tree["specs"] = [
            {"name": d.name}
            for d in sorted(specs_dir.iterdir())
            if d.is_dir()
        ]

    return tree


@router.get("/projects/{project_id}/file")
def read_file(project_id: str, path: str = Query(...)):
    base = _get_effective_path(project_id)

    # Security: prevent path traversal
    file_path = (base / path).resolve()
    if not str(file_path).startswith(str(base.resolve())):
        raise HTTPException(403, "Path traversal not allowed")

    if not file_path.exists():
        raise HTTPException(404, f"File not found: {path}")

    return {"content": file_path.read_text()}


@router.get("/projects/{project_id}/tasks")
def get_tasks(project_id: str, path: str = Query(...)):
    base = _get_effective_path(project_id)

    file_path = (base / path).resolve()
    if not str(file_path).startswith(str(base.resolve())):
        raise HTTPException(403, "Path traversal not allowed")

    if not file_path.exists():
        raise HTTPException(404, f"File not found: {path}")

    content = file_path.read_text()
    groups = _parse_tasks(content)
    total = sum(g["total"] for g in groups)
    done = sum(g["done"] for g in groups)

    return {"groups": groups, "total": total, "done": done}


def _parse_tasks(markdown: str) -> list[dict]:
    lines = markdown.split("\n")
    groups = []
    current_group = None
    task_stack = []

    for line in lines:
        heading_match = re.match(r"^##\s+(.+)", line)
        if heading_match:
            if current_group:
                groups.append(current_group)
            current_group = {
                "title": heading_match.group(1).strip(),
                "tasks": [],
                "total": 0,
                "done": 0,
            }
            task_stack = []
            continue

        if not current_group:
            continue

        task_match = re.match(r"^(\s*)[-*]\s+\[(\s|x)\]\s+(.+)", line)
        if task_match:
            indent = len(task_match.group(1))
            done = task_match.group(2) == "x"
            text = task_match.group(3).strip()

            task = {"id": str(len(current_group["tasks"])), "text": text, "done": done, "children": []}

            while task_stack and task_stack[-1]["indent"] >= indent:
                task_stack.pop()

            if not task_stack:
                current_group["tasks"].append(task)
            else:
                task_stack[-1]["task"]["children"].append(task)

            task_stack.append({"task": task, "indent": indent})
            current_group["total"] += 1
            if done:
                current_group["done"] += 1

    if current_group:
        groups.append(current_group)

    return groups
