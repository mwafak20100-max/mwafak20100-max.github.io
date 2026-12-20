#!/usr/bin/env python3
"""Post today's matches to the Telegram channel.

Reads sport/today/today.json (written by scripts/sport_today.py), builds one
message in Arabic and sends it with the channel bot. Only the morning run calls
this, and a date in sport/today/last-post.txt keeps it to one post a day.

Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (both from GitHub Secrets).
"""

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "sport", "today", "today.json")
MAP = os.path.join(ROOT, "sport", "today", "channels.json")
STATE = os.path.join(ROOT, "sport", "today", "last-post.txt")
PAGE = "https://tools-library.pages.dev/sport/today/"
TZ = ZoneInfo("Africa/Cairo")
MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
          "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
LIMIT = 3800


def ar_digits(text):
    return str(text).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))


def ar_date(dt):
    return "%s %s %s" % (ar_digits(dt.day), MONTHS[dt.month - 1], ar_digits(dt.year))


def ar_clock(iso):
    dt = datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(TZ)
    hour = dt.hour % 12 or 12
    return "%s:%s%s" % (ar_digits(hour), ar_digits("%02d" % dt.minute), "ص" if dt.hour < 12 else "م")


def esc(text):
    return (text or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build_message(data):
    day = datetime.fromisoformat(data["date"] + "T00:00:00+02:00")
    head = ("⚽️ <b>ماتشات النهاردة</b> — %s\n"
            "<i>المواعيد بتوقيت القاهرة</i>\n" % ar_date(day))
    # Keep the competitions in the order of the map file, then anything else.
    try:
        wanted = [lg["label"] for lg in json.loads(open(MAP, encoding="utf-8").read())["leagues"]]
    except (OSError, KeyError, ValueError):
        wanted = []
    lines, seen = [], []
    for m in data["matches"]:
        if m["label"] not in seen:
            seen.append(m["label"])
    order = [l for l in wanted if l in seen] + [l for l in seen if l not in wanted]
    for label in order:
        rows = [m for m in data["matches"] if m["label"] == label]
        block = ["", "<b>%s</b>" % esc(label)]
        for m in rows:
            channel = m["channel"] or "—"
            block.append("• %s · %s × %s · %s" % (
                ar_clock(m["kickoff_utc"]), esc(m["home"]), esc(m["away"]), esc(channel)))
        lines.append("\n".join(block))
    tail = "\n\n📄 الجدول كامل وبيتحدّث لوحده:\n" + PAGE
    body = head + "\n".join(lines)
    if len(body) + len(tail) > LIMIT:
        body = body[:LIMIT - len(tail) - 40] + "\n…"
    return body + tail


def main():
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat:
        print("::warning::TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID are not set, skipping the post")
        return 0
    if not os.path.exists(DATA):
        print("::warning::%s is missing, skipping the post" % DATA)
        return 0

    data = json.loads(open(DATA, encoding="utf-8").read())
    posted = open(STATE, encoding="utf-8").read().strip() if os.path.exists(STATE) else ""
    if posted == data["date"]:
        print("already posted for %s, nothing to do" % data["date"])
        return 0
    if not data["matches"]:
        print("no matches today, not posting")
        return 0

    text = build_message(data)
    body = json.dumps({"chat_id": chat, "text": text, "parse_mode": "HTML",
                       "disable_web_page_preview": False}).encode()
    req = urllib.request.Request(
        "https://api.telegram.org/bot%s/sendMessage" % token, data=body,
        headers={"Content-Type": "application/json"})
    try:
        resp = json.load(urllib.request.urlopen(req, timeout=30))
    except urllib.error.HTTPError as exc:
        # A refused post (bot not an admin, wrong chat) must never fail the job
        # that publishes the page: warn and carry on.
        print("::warning::telegram rejected the post: %s %s" % (exc.code, exc.read().decode()[:300]))
        return 0
    except urllib.error.URLError as exc:
        print("::warning::telegram unreachable: %s" % exc)
        return 0
    if not resp.get("ok"):
        print("::warning::telegram refused: %s" % json.dumps(resp)[:300])
        return 0
    with open(STATE, "w", encoding="utf-8") as fh:
        fh.write(data["date"] + "\n")
    print("posted %d matches for %s" % (len(data["matches"]), data["date"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
