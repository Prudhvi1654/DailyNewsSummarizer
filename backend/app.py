import html
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from summarizer import summarize_news

backend_dir = os.path.dirname(__file__)
project_dir = os.path.abspath(os.path.join(backend_dir, ".."))
frontend_dist = os.path.join(project_dir, "frontend", "dist")
app = Flask(__name__, static_folder=frontend_dist, static_url_path="")
CORS(app)

_feed_cache = {"articles": [], "expires_at": 0}
FEED_URLS = (
    ("https://feeds.bbci.co.uk/news/world/rss.xml", "BBC News"),
    ("https://feeds.reuters.com/reuters/worldNews", "Reuters"),
    ("https://feeds.feedburner.com/ndtvnews-top-stories", "NDTV"),
)


def _clean_text(value):
    if not value:
        return ""
    value = html.unescape(re.sub(r"<[^>]+>", " ", value))
    return re.sub(r"\s+", " ", value).strip()


def _category(title, description=""):
    text = f"{title} {description}".lower()
    if any(word in text for word in ("market", "stock", "economy", "trade", "bank", "shares")):
        return "Markets"
    if any(word in text for word in ("ai ", "technology", "tech", "software", "internet", "cyber")):
        return "Technology"
    if any(word in text for word in ("climate", "weather", "environment", "flood", "storm")):
        return "Climate"
    if any(word in text for word in ("sport", "football", "cricket", "match", "tennis", "olympic")):
        return "Sports"
    if any(word in text for word in ("health", "hospital", "medical", "vaccine", "doctor")):
        return "Health"
    if any(word in text for word in ("business", "company", "industry", "startup", "corporate")):
        return "Business"
    return "News"


def _fetch_trending_news(force=False):
    now = time.time()
    if not force and _feed_cache["articles"] and now < _feed_cache["expires_at"]:
        return _feed_cache["articles"]

    articles = []
    seen_urls = set()

    for feed_url, source_name in FEED_URLS:
        try:
            req = urllib.request.Request(feed_url, headers={"User-Agent": "DailyNewsSummarizer/1.0"})
            with urllib.request.urlopen(req, timeout=12) as response:
                root = ET.fromstring(response.read())

            for item in root.findall(".//item"):
                title = _clean_text(item.findtext("title"))
                link = _clean_text(item.findtext("link"))
                description = _clean_text(
                    item.findtext("description")
                    or item.findtext("{http://purl.org/rss/1.0/modules/content/}encoded")
                )

                if not title or not link or link in seen_urls:
                    continue
                seen_urls.add(link)

                articles.append({
                    "title": title,
                    "description": description,
                    "url": link,
                    "source": source_name,
                    "publishedAt": _clean_text(item.findtext("pubDate")),
                    "category": _category(title, description),
                    "content": description,
                })
                if len(articles) >= 18:
                    break
        except Exception:
            continue
        if len(articles) >= 18:
            break

    if articles:
        _feed_cache["articles"] = articles
        _feed_cache["expires_at"] = now + 300
    return articles


@app.route("/")
def home():
    if os.path.isfile(os.path.join(frontend_dist, "index.html")):
        return app.send_static_file("index.html")
    return jsonify({
        "name": "Daily News Summarizer API",
        "status": "running",
        "frontend": "Run npm run dev in the frontend directory",
    })


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/summarize", methods=["POST"])
def summarize():
    data = request.get_json(silent=True)
    article = ""
    if data:
        article = data.get("text", "") or ""

    if not article.strip():
        return jsonify({
            "summary": "",
            "error": "Please enter some news text to summarize."
        }), 400

    try:
        summary = summarize_news(article)
    except Exception as exc:
        app.logger.exception("Summarization failed")
        return jsonify({
            "summary": "",
            "error": f"Summarization is unavailable: {str(exc)}"
        }), 502

    if not summary:
        return jsonify({
            "summary": "",
            "error": "The summarizer returned no result. Please try a longer article."
        }), 502

    return jsonify({"summary": summary})


@app.route("/trending-news")
def trending_news():
    force = request.args.get("refresh") == "1"
    articles = _fetch_trending_news(force=force)
    if articles:
        return jsonify({"articles": articles})

    return jsonify({
        "articles": [],
        "error": "Unable to load trending news. Please try again."
    }), 503


if __name__ == "__main__":
    app.run(debug=True)
