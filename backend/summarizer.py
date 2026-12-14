import re

import ollama


def _extractive_fallback(news_text):
    """Keep summarization usable when Ollama is not available on the host."""
    text = re.sub(r"\s+", " ", news_text).strip()
    if not text:
        return ""

    sentences = re.split(r"(?<=[.!?])\s+", text)
    candidates = [sentence.strip(" \n\t•*-") for sentence in sentences]
    candidates = [sentence for sentence in candidates if len(sentence) >= 20]

    if not candidates:
        candidates = [text]

    selected = candidates[:5]
    return "\n".join(f"• {sentence}" for sentence in selected)


def summarize_news(news_text):
    if not news_text or not news_text.strip():
        return ""

    try:
        response = ollama.chat(
            model="qwen2.5:3b",
            messages=[
                {
                    "role": "system",
                    "content": """
You are a professional news summarization assistant.
Summarize the user's news article in exactly 5 concise bullet points.
Write in the exact same language as the input. Do not translate or add information.
Include only the most important facts and return only the bullet points.
""",
                },
                {"role": "user", "content": news_text},
            ],
        )
        summary = response.get("message", {}).get("content", "").strip()
        return summary or _extractive_fallback(news_text)
    except Exception:
        return _extractive_fallback(news_text)
