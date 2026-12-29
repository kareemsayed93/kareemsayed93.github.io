#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
يقرأ RSS قناة يوتيوب، يضيف الفيديوهات الجديدة على data/videos.json،
وبعد كده يعيد بناء بلوك «آخر الحلقات» في الصفحة الرئيسية وبلوك شبكة
الحلقات في /seerah/ — من غير أي مكتبة خارجية.
بيشتغل من GitHub Action يوميًا، ولو مفيش جديد مش بيكتب أي حاجة.
"""

import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "videos.json")
HOME = os.path.join(ROOT, "index.html")
SEERAH = os.path.join(ROOT, "seerah", "index.html")
EN_HOME = os.path.join(ROOT, "en", "index.html")

FEED = "https://www.youtube.com/feeds/videos.xml?channel_id={cid}"
NS = {
    "a": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "media": "http://search.yahoo.com/mrss/",
}
UA = "Mozilla/5.0 (compatible; kareemsayed93-site-bot/1.0)"
LATEST_COUNT = 6


def load_data():
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def fetch_feed(channel_id):
    req = urllib.request.Request(
        FEED.format(cid=channel_id), headers={"User-Agent": UA}
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def parse_feed(raw):
    root = ET.fromstring(raw)
    out = []
    for e in root.findall("a:entry", NS):
        vid = e.findtext("yt:videoId", namespaces=NS)
        title = e.findtext("a:title", namespaces=NS) or ""
        pub = (e.findtext("a:published", namespaces=NS) or "")[:10]
        if vid:
            out.append({"id": vid, "title": title.strip(), "published": pub})
    return out


def merge(existing, fresh):
    by_id = {v["id"]: v for v in existing}
    for v in fresh:
        old = by_id.get(v["id"])
        if old is None:
            by_id[v["id"]] = v
        else:
            # العنوان بيتغير أحيانًا على يوتيوب؛ ناخد الأحدث من غير ما نضيّع التاريخ
            old["title"] = v["title"] or old["title"]
            old["published"] = old["published"] or v["published"]
    return sorted(by_id.values(), key=lambda v: (v["published"], v["id"]), reverse=True)


def esc(s):
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def display_title(t):
    t = re.sub(r"^\s*السيرة النبوية\s*ﷺ\s*\|\s*", "", t)
    t = re.sub(r"\s*#Shorts\s*$", "", t, flags=re.I)
    return t.strip()


def poster(vid):
    # oar2 = المصغّر العمودي بتاع الشورتس (1080×1920). لو مش موجود،
    # app.js بيقع لوحده على hqdefault.
    return "https://i.ytimg.com/vi/%s/oar2.jpg" % vid


def card(v):
    t = esc(display_title(v["title"]))
    return (
        '        <article class="latest-card">\n'
        '          <div class="player vertical" data-video="%s" data-poster="%s" data-title="%s"></div>\n'
        "          <h3>%s</h3>\n"
        "        </article>\n" % (v["id"], poster(v["id"]), t, t)
    )


def replace_block(html, name, inner):
    start = "<!-- %s:START -->" % name
    end = "<!-- %s:END -->" % name
    if start not in html or end not in html:
        # الصفحة دي مابقاش فيها البلوك (زي الرئيسية بعد ما اتغيّرت لكارت واحد)
        return html, False
    head, rest = html.split(start, 1)
    _, tail = rest.split(end, 1)
    return head + start + "\n" + inner + "      " + end + tail, True


def write_if_changed(path, text):
    old = None
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            old = f.read()
    if old == text:
        return False
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return True


def main():
    data = load_data()
    raw = fetch_feed(data["channel_id"])
    data["videos"] = merge(data["videos"], parse_feed(raw))

    changed = write_if_changed(
        DATA, json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    )

    videos = data["videos"]
    seerah = [v for v in videos if "السيرة" in v["title"]]

    with open(HOME, encoding="utf-8") as f:
        home = f.read()
    home_new, _ = replace_block(
        home, "LATEST", "".join(card(v) for v in videos[:LATEST_COUNT])
    )
    changed = write_if_changed(HOME, home_new) or changed

    with open(SEERAH, encoding="utf-8") as f:
        seerah_html = f.read()
    seerah_new, _ = replace_block(
        seerah_html, "SEERAH", "".join(card(v) for v in seerah)
    )
    changed = write_if_changed(SEERAH, seerah_new) or changed

    if os.path.exists(EN_HOME):
        with open(EN_HOME, encoding="utf-8") as f:
            en_html = f.read()
        en_new, _ = replace_block(
            en_html, "LATESTEN", "".join(card(v) for v in videos[:LATEST_COUNT])
        )
        changed = write_if_changed(EN_HOME, en_new) or changed

    print("videos: %d · seerah: %d · changed: %s" % (len(videos), len(seerah), changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
