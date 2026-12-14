
import re
import ollama


def _extractive_fallback(news_text):
    text = re.sub(r"\s+", " ", news_text).strip()

    if not text:
        return ""

    sentences = re.split(r"(?<=[.!?])\s+", text)
    candidates = [
        sentence.strip(" \n\t•*-")
        for sentence in sentences
        if len(sentence.strip()) >= 20
    ]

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
Summarize the article in exactly 5 concise bullet points.
Use the same language as the input.
Do not translate or add information.
Return only bullet points.
"""
                },
                {"role": "user", "content": news_text},
            ],
        )

        summary = response.get("message", {}).get("content", "").strip()
        return summary or _extractive_fallback(news_text)

    except Exception:
        return _extractive_fallback(news_text)
