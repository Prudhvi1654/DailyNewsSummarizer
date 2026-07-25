import json
import os
import re
import urllib.request
from flask import Flask, request, jsonify
from flask_cors import CORS
from summarizer import summarize_news

frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
app = Flask(__name__, static_folder=frontend_dir, static_url_path="")
CORS(app)


def _fetch_trending_news():
    feed_urls = [
        "https://api.rss2json.com/v1/api.json?rss_url=https://feeds.feedburner.com/Reuters/worldNews",
        "https://api.rss2json.com/v1/api.json?rss_url=https://feeds.feedburner.com/ndtvnews-top-stories",
    ]

    for feed_url in feed_urls:
        try:
            req = urllib.request.Request(feed_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=8) as response:
                payload = json.loads(response.read().decode("utf-8"))

            if payload.get("status") != "ok":
                continue

            items = []
            for item in payload.get("items", [])[:8]:
                description = re.sub(r"<[^>]+>", "", item.get("description") or "")
                description = re.sub(r"\s+", " ", description).strip()
                items.append({
                    "title": item.get("title", "Untitled story"),
                    "description": description,
                    "url": item.get("link"),
                    "source": item.get("author") or item.get("source") or "Live feed",
                    "publishedAt": item.get("pubDate"),
                    "category": "News",
                    "content": item.get("content") or "",
                })

            if items:
                return items
        except Exception:
            continue

    return []


@app.route("/")
def home():
    return app.send_static_file("index.html")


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

    summary = summarize_news(article)
    return jsonify({
        "summary": summary
    })


@app.route("/trending-news")
def trending_news():
    articles = _fetch_trending_news()
    if articles:
        return jsonify({"articles": articles})

    return jsonify({
        "articles": [],
        "error": "Unable to load trending news. Please try again."
    }), 503


if __name__ == "__main__":
    app.run(debug=True)
