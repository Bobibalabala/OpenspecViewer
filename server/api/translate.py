import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from storage import load_settings
from logger import get_logger

router = APIRouter()

log = get_logger()


class TranslateRequest(BaseModel):
    content: str
    sourceLang: str = "auto"
    targetLang: str = "zh"
    profileId: str | None = None


@router.post("/translate")
async def translate(body: TranslateRequest):
    settings = load_settings()
    profiles = settings.get("profiles", [])
    active_profile_id = settings.get("activeProfileId", "")

    # Resolve profile
    profile_id = body.profileId or active_profile_id
    profile = next((p for p in profiles if p.get("id") == profile_id), None)
    if not profile and profiles:
        profile = profiles[0]

    if not profile:
        raise HTTPException(400, "No model profiles configured. Add a profile in Settings.")

    base_url = profile.get("baseUrl", "").strip()
    api_key = profile.get("apiKey", "").strip()
    model = profile.get("model", "gpt-4o").strip()

    if not base_url or not api_key:
        raise HTTPException(400, "LLM not configured. Set Base URL and API Key in settings.")

    src_label = {"en": "English", "zh": "Chinese", "auto": "auto-detect"}.get(body.sourceLang, body.sourceLang)
    tgt_label = {"en": "English", "zh": "Chinese"}.get(body.targetLang, body.targetLang)

    log.info(
        "Translation request | model=%s | %s → %s | content_len=%d",
        model, src_label, tgt_label, len(body.content),
    )

    system_prompt = (
        f"You are a Markdown translation assistant. Translate the following Markdown content from {src_label} to {tgt_label}.\n\n"
        "IMPORTANT RULES:\n"
        "1. Preserve ALL Markdown syntax exactly as-is: # ## ### headings, - * list markers, [x] [ ] checkboxes, "
        "`code`, ``` code blocks, | tables |, > blockquotes, **bold**, *italic*, [links](url)\n"
        "2. Only translate human-readable TEXT content, not code, URLs, or technical identifiers\n"
        "3. Keep all YAML frontmatter unchanged if present\n"
        "4. Preserve the original line structure and paragraph breaks\n"
        "5. Output ONLY the translated Markdown, no explanations or prefixes"
    )

    url = base_url.rstrip("/") + "/chat/completions"
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            resp = await client.post(
                url,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": body.content},
                    ],
                    "temperature": 0.3,
                    "enable_thinking": False,
                },
            )
            if resp.status_code != 200:
                error_body = resp.text[:500]
                log.error(
                    "LLM API error | status=%d | url=%s | response=%s",
                    resp.status_code, url, error_body,
                )
                raise HTTPException(502, f"LLM API error ({resp.status_code}): {error_body}")

            data = resp.json()
            translated = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            if not translated:
                log.error(
                    "Empty translation returned | model=%s | response_keys=%s",
                    model, list(data.keys()) if isinstance(data, dict) else type(data).__name__,
                )
                raise HTTPException(502, "No translation returned from LLM")

            log.info("Translation success | result_len=%d", len(translated))
            return {"translated": translated}

    except HTTPException:
        raise
    except httpx.TimeoutException:
        log.error("LLM API timeout | url=%s | timeout=120s", url)
        raise HTTPException(504, "Translation request timed out. The LLM API did not respond within 120 seconds.")
    except httpx.ConnectError as e:
        log.error("LLM API connection error | url=%s | error=%s", url, str(e))
        raise HTTPException(502, f"Cannot connect to LLM API: {url}. Check your Base URL.")
    except Exception as e:
        log.error("Translation unexpected error | type=%s | error=%s", type(e).__name__, str(e))
        raise HTTPException(500, f"Translation error: {type(e).__name__}: {str(e)}")
