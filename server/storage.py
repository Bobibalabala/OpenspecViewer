import json
import os
import uuid
from pathlib import Path

CONFIG_DIR = Path.home() / ".openspec-viewer"
PROJECTS_FILE = CONFIG_DIR / "projects.json"
SETTINGS_FILE = CONFIG_DIR / "settings.json"

DEFAULT_SETTINGS = {
    "profiles": [],
    "activeProfileId": "",
    "pollingInterval": 0,
    "sourceLang": "auto",
    "targetLang": "zh",
}


def _ensure_dir():
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)


def load_projects() -> list[dict]:
    _ensure_dir()
    if not PROJECTS_FILE.exists():
        return []
    try:
        return json.loads(PROJECTS_FILE.read_text())
    except (json.JSONDecodeError, OSError):
        return []


def save_projects(projects: list[dict]):
    _ensure_dir()
    PROJECTS_FILE.write_text(json.dumps(projects, indent=2))


def load_settings() -> dict:
    _ensure_dir()
    if not SETTINGS_FILE.exists():
        return dict(DEFAULT_SETTINGS)
    try:
        saved = json.loads(SETTINGS_FILE.read_text())
        # Migration: old single-model format → profiles list
        if "llmBaseUrl" in saved or "llmApiKey" in saved or "llmModel" in saved:
            profile = {
                "id": str(uuid.uuid4()),
                "name": "Default",
                "baseUrl": saved.pop("llmBaseUrl", ""),
                "apiKey": saved.pop("llmApiKey", ""),
                "model": saved.pop("llmModel", "gpt-4o"),
            }
            saved["profiles"] = [profile]
            saved["activeProfileId"] = profile["id"]
            save_settings(saved)
        return {**DEFAULT_SETTINGS, **saved}
    except (json.JSONDecodeError, OSError):
        return dict(DEFAULT_SETTINGS)


def save_settings(settings: dict):
    _ensure_dir()
    SETTINGS_FILE.write_text(json.dumps(settings, indent=2))
