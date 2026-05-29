import uuid
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from storage import load_projects, save_projects

router = APIRouter()


class ProjectCreate(BaseModel):
    path: str


@router.get("/projects")
def list_projects():
    return load_projects()


@router.post("/projects")
def add_project(body: ProjectCreate):
    p = Path(body.path).expanduser().resolve()
    if not p.exists():
        raise HTTPException(400, f"Path does not exist: {p}")

    # Check for openspec/ subdirectory or direct openspec structure
    openspec_dir = p / "openspec"
    has_openspec_sub = openspec_dir.is_dir()
    has_changes = (p / "changes").is_dir()
    has_specs = (p / "specs").is_dir()

    if not has_openspec_sub and not (has_changes or has_specs):
        raise HTTPException(
            400,
            "Directory does not contain an openspec/ folder or changes/specs directly. "
            "Select a project root (e.g. ~/my-project) that contains openspec/, or the openspec/ folder itself.",
        )

    # Determine effective openspec path
    if has_changes or has_specs:
        effective_path = str(p)
    else:
        effective_path = str(openspec_dir)

    projects = load_projects()

    # Check duplicate
    for proj in projects:
        if proj.get("effective_path") == effective_path:
            raise HTTPException(400, "Project already added")

    project = {
        "id": str(uuid.uuid4()),
        "name": p.name,
        "path": str(p),
        "effective_path": effective_path,
    }
    projects.append(project)
    save_projects(projects)
    return project


@router.delete("/projects/{project_id}")
def remove_project(project_id: str):
    projects = load_projects()
    projects = [p for p in projects if p["id"] != project_id]
    save_projects(projects)
    return {"ok": True}
