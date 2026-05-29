from fastapi import APIRouter
from pydantic import BaseModel
from storage import load_settings, save_settings, DEFAULT_SETTINGS

router = APIRouter()


class SettingsUpdate(BaseModel):
    profiles: list[dict] | None = None
    activeProfileId: str | None = None
    pollingInterval: int | None = None
    sourceLang: str | None = None
    targetLang: str | None = None


def _mask_api_keys(settings: dict) -> dict:
    for p in settings.get("profiles", []):
        key = p.get("apiKey", "")
        if key and len(key) > 8:
            p["apiKey"] = key[:4] + "****" + key[-4:]
    return settings


def _preserve_masked_keys(incoming: list[dict], stored: list[dict]) -> list[dict]:
    stored_by_id = {p.get("id"): p for p in stored}
    for p in incoming:
        key = p.get("apiKey", "")
        if "****" in key and p.get("id") in stored_by_id:
            p["apiKey"] = stored_by_id[p["id"]].get("apiKey", key)
    return incoming


@router.get("/settings")
def get_settings():
    settings = load_settings()
    return _mask_api_keys(dict(settings))


@router.put("/settings")
def update_settings(body: SettingsUpdate):
    settings = load_settings()
    updates = body.model_dump(exclude_none=True)

    if updates.get("profiles") is not None:
        updates["profiles"] = _preserve_masked_keys(
            updates["profiles"], settings.get("profiles", [])
        )

    settings.update(updates)
    save_settings(settings)
    return _mask_api_keys(settings)
