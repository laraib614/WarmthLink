import json
from typing import Any

import boto3
import httpx

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.models.schemas import AiParseResponse, AiTranslateResponse

logger = get_logger("warmthlink.ai")

CATEGORY_KEYWORDS: dict[str, tuple[str, ...]] = {
    "winter_clothing": ("coat", "jacket", "blanket", "gloves", "scarf", "boots", "sweater", "hat", "socks", "winter"),
    "food": ("food", "meal", "groceries", "soup", "bread", "rice", "milk", "baby formula", "water"),
    "heating": ("heater", "heating", "propane", "fuel", "fireplace", "warmth", "radiator"),
    "shelter": ("shelter", "bed", "tent", "sleeping bag", "housing", "room", "mattress"),
    "medical": ("medicine", "medical", "first aid", "inhaler", "thermometer", "bandage", "clinic"),
}

HIGH_URGENCY_KEYWORDS = ("urgent", "emergency", "freezing", "tonight", "immediately", "critical", "elderly", "baby", "infant")
LOW_URGENCY_KEYWORDS = ("next week", "whenever", "spare", "extra", "optional")


class AIService:
    """Advisory AI service backed by Groq API (SSM SecureString key) with deterministic fallback."""

    def __init__(self, settings: Settings | None = None, ssm_client: Any = None):
        self.settings = settings or get_settings()
        self._ssm_client = ssm_client
        self._cached_api_key: str | None = None

    def _get_groq_api_key(self) -> str | None:
        if self.settings.groq_api_key:
            return self.settings.groq_api_key
        if self._cached_api_key:
            return self._cached_api_key
        if self.settings.is_local:
            return None
        try:
            client = self._ssm_client or boto3.client("ssm", region_name=self.settings.aws_region)
            resp = client.get_parameter(
                Name=self.settings.groq_ssm_param_name,
                WithDecryption=True,
            )
            self._cached_api_key = resp["Parameter"]["Value"]
            return self._cached_api_key
        except Exception as exc:
            logger.warning("Failed to load Groq API key from SSM", extra={"extra_data": {"error": str(exc)}})
            return None

    @staticmethod
    def deterministic_parse(text: str, language_hint: str | None = None) -> AiParseResponse:
        lower = text.lower()
        category = "other"
        matched_items: list[str] = []

        for cat, keywords in CATEGORY_KEYWORDS.items():
            hits = [kw for kw in keywords if kw in lower]
            if hits:
                if category == "other":
                    category = cat
                matched_items.extend(hits)

        if not matched_items:
            matched_items = ["winter essentials"]

        if any(kw in lower for kw in HIGH_URGENCY_KEYWORDS):
            urgency = "high"
        elif any(kw in lower for kw in LOW_URGENCY_KEYWORDS):
            urgency = "low"
        else:
            urgency = "medium"

        # Deduplicate preserving order
        seen: set[str] = set()
        unique_items = [x for x in matched_items if not (x in seen or seen.add(x))][:8]

        title_snippet = text.strip().splitlines()[0][:70].strip()
        if len(text.strip()) > 70:
            title_snippet = title_snippet.rstrip("., ") + "..."

        return AiParseResponse(
            title=title_snippet or "Winter Aid Request",
            category=category,  # type: ignore[arg-type]
            items=unique_items,
            urgencyAdvisory=urgency,  # type: ignore[arg-type]
            summary=f"Advisory summary: Request for {', '.join(unique_items)}.",
            detectedLanguage=language_hint or "en",
            advisory=True,
        )

    async def parse_request(self, text: str, language_hint: str | None = None) -> AiParseResponse:
        api_key = self._get_groq_api_key()
        if not api_key:
            return self.deterministic_parse(text, language_hint)

        system_prompt = (
            "You help community members turn rough or multilingual notes (including Hindi, Hinglish, Urdu, Arabic, French, or Spanish) "
            "into a clear, warm, respectful winter-aid request in plain English without inventing facts. "
            "Return ONLY a JSON object with keys: "
            "title (concise clear English title, max 80 chars), "
            "category (one of: winter_clothing, food, shelter, medical, heating, other), "
            "items (array of short English item strings), "
            "urgencyAdvisory (one of: low, medium, high), "
            "summary (a clear, respectful 2-3 sentence English description written for neighbours and donors explaining what is needed and who it helps, without adding fake details), "
            "detectedLanguage (ISO 639-1 code like en, hi, ur, ar, fr, es)."
        )
        candidate_models = [self.settings.groq_model]
        if "openai/gpt-oss-20b" not in candidate_models:
            candidate_models.append("openai/gpt-oss-20b")

        last_err = ""
        try:
            async with httpx.AsyncClient(timeout=self.settings.groq_timeout_seconds) as client:
                for model in candidate_models:
                    resp = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {api_key}",
                            "User-Agent": "WarmthLink/1.0",
                        },
                        json={
                            "model": model,
                            "temperature": 0.2,
                            "max_tokens": 450,
                            "response_format": {"type": "json_object"},
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": text},
                            ],
                        },
                    )
                    if resp.status_code in (404, 429):
                        last_err = f"{model} HTTP {resp.status_code}: {resp.text[:160]}"
                        continue
                    resp.raise_for_status()
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = json.loads(content)
                    valid_categories = {"winter_clothing", "food", "shelter", "medical", "heating", "other"}
                    valid_urgencies = {"low", "medium", "high"}
                    raw_cat = str(parsed.get("category", "other")).strip().lower()
                    raw_urg = str(parsed.get("urgencyAdvisory", "medium")).strip().lower()
                    raw_items = parsed.get("items", ["winter essentials"])
                    safe_items = (
                        [str(i).strip()[:80] for i in raw_items if str(i).strip()][:10]
                        if isinstance(raw_items, list)
                        else ["winter essentials"]
                    ) or ["winter essentials"]
                    return AiParseResponse(
                        title=str(parsed.get("title", "Winter Aid Request")).strip()[:160] or "Winter Aid Request",
                        category=raw_cat if raw_cat in valid_categories else "other",  # type: ignore[arg-type]
                        items=safe_items,
                        urgencyAdvisory=raw_urg if raw_urg in valid_urgencies else "medium",  # type: ignore[arg-type]
                        summary=str(parsed.get("summary", text[:300])).strip()[:800],
                        detectedLanguage=str(parsed.get("detectedLanguage", language_hint or "en")).strip()[:16] or "en",
                        advisory=True,
                    )
        except Exception as exc:
            last_err = str(exc)

        logger.warning("Groq parse failed; using deterministic fallback", extra={"extra_data": {"error": last_err}})
        return self.deterministic_parse(text, language_hint)

    async def translate_text(self, text: str, target_language: str) -> AiTranslateResponse:
        api_key = self._get_groq_api_key()
        if not api_key:
            return AiTranslateResponse(
                translatedText=f"[{target_language}] {text}",
                targetLanguage=target_language,
                advisory=True,
            )

        candidate_models = [self.settings.groq_model]
        if "openai/gpt-oss-20b" not in candidate_models:
            candidate_models.append("openai/gpt-oss-20b")

        last_err = ""
        try:
            async with httpx.AsyncClient(timeout=self.settings.groq_timeout_seconds) as client:
                for model in candidate_models:
                    resp = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {api_key}",
                            "User-Agent": "WarmthLink/1.0",
                        },
                        json={
                            "model": model,
                            "temperature": 0.1,
                            "max_tokens": 250,
                            "messages": [
                                {
                                    "role": "system",
                                    "content": f"Translate the user's text into {target_language}. Return ONLY the translated text.",
                                },
                                {"role": "user", "content": text},
                            ],
                        },
                    )
                    if resp.status_code in (404, 429):
                        last_err = f"{model} HTTP {resp.status_code}: {resp.text[:160]}"
                        continue
                    resp.raise_for_status()
                    translated = resp.json()["choices"][0]["message"]["content"].strip()
                    return AiTranslateResponse(
                        translatedText=translated or text,
                        targetLanguage=target_language,
                        advisory=True,
                    )
        except Exception as exc:
            last_err = str(exc)

        logger.warning("Groq translate failed; returning fallback", extra={"extra_data": {"error": last_err}})
        return AiTranslateResponse(
            translatedText=f"[{target_language}] {text}",
            targetLanguage=target_language,
            advisory=True,
        )
