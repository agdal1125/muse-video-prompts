"""Rebuild the public, attributed scene index. No creator prompt text goes here."""
from csv import DictReader
from fractions import Fraction
import json
import re
from urllib.parse import urlparse

from sources import ROOT, SOURCES, examples, load, save

DATA = ROOT / "data"
TOPICS = {
    "selfie-vlog-video": "selfie-vlog", "boyfriend-pov-video": "boyfriend-pov",
    "fashion-closeup-video": "fashion-portrait", "80s-90s-retro-video": "retro",
    "cinematic-story-drama": "cinematic-story", "transitions-outfit-change": "transitions",
    "documentary-landscapes": "documentary-landscape", "dance-choreography": "dance",
    "ancient-chinese-aesthetics": "period-historical",
}
EXTRAS = {
    "windswept-beach-white-scarf-hair-tuck": "fashion-portrait",
    "retro-ferry-porthole-pink-hair-breeze-cinematic": "retro",
    "veiled-on-the-clouds": "fantasy-animation", "ferry-window-light": "fashion-portrait",
    "close-up-chat": "selfie-vlog",
}
REFERENCE = re.compile(
    r"(?<!无需)参考图|原图人物|参考照|参考人物|参照图|上传图片|上传的图片|@图片|肖像图1|强锁首帧|第二张图是|"
    r"提供的首帧|用首帧锁定|作为第零帧|(?<!no )(?:reference|source|attached|uploaded|provided|input)"
    r" (?:image|photo|sheet)(?! (?:is )?needed)", re.I
)
# Reviewed against the text. A negated reference or a cover frame alone needs no asset.
WITH_REFERENCE = {
    "MV067", "MV071", "MV079", "MV084", "MV086", "MV088", "MV090", "MV102",
    "MV140", "MV141", "MV142", "MV143", "MV144", "MV145", "MV146",
    "MV187", "MV190", "MV196", "MV202",
}
NO_REFERENCE = {"MV068", "MV082", "MV113", "MV127", "MV128", "MV131", "MV149"}


def read(file):
    return json.loads((DATA / file).read_text("utf-8"))


def checked(url, hosts):
    if not url:
        return None
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.netloc not in hosts.split():
        raise ValueError(f"Unexpected source URL {url}")
    return url


def page(repo, file):
    meta = SOURCES[repo]
    return f"https://github.com/{meta['repo']}/blob/{meta['commit']}/{file}"


def versions():
    timings, media = read("timings.json"), read("media.json")
    notes = read("notes.json")
    for r in load("api"):
        key = r["id"]
        post = checked(r["url"], "x.com")
        posts = dict.fromkeys(checked(p["url"], "x.com") for p in r["also_posted_by"])
        posts.pop(post, None)
        clip = None
        if r["video_url"]:
            clip = dict(url=checked(r["video_url"], "video.twimg.com"),
                        poster=checked(r["poster_url"], "pbs.twimg.com"), **media[key])
            if key in ("MV170", "MV205"):
                clip["related"] = True
        lang = {"MV075": "English + Vietnamese", "MV090": "Japanese"}.get(key, r["language"])
        ratio = r["aspect"]
        ratio_source = None
        if key == "MV168" and "2.39:1" in r["text"]:
            ratio, ratio_source = "2.39:1", "prompt"
        if not ratio and clip and not clip.get("related"):
            exact = Fraction(clip["width"], clip["height"])
            if max(exact.numerator, exact.denominator) <= 16:
                ratio = f"{exact.numerator}:{exact.denominator}"
                ratio_source = "preview"
        reference = (r["needs_reference"] or key in WITH_REFERENCE) and key not in NO_REFERENCE
        if r["usage_note"] and key not in notes:
            raise ValueError(f"Missing usage note for {key}")
        yield dict(id=key, repo="api", category=r["category"], kind="video", lang=lang,
                   title=r["title_en"], zh=r["title_zh"], author=r["author"], post=post,
                   gallery=checked(r["gallery_url"], "apimodels.app"), source=page("api", r["page"]),
                   reposts=list(posts), date=r["date"], seconds=timings.get(key, r["seconds"]),
                   ratio=ratio, ratioSource=ratio_source, reference=reference, media=clip, note=notes.pop(key, None))

    for r in load("awesome"):
        key = r["slug"]
        post = checked(r.get("sourceUrl"), "x.com")
        kind = r["kind"]
        category = TOPICS.get(r.get("topicSlug")) or EXTRAS.get(key, "cinematic-story")
        if kind == "image":
            category = "product" if "Ecommerce & Poster" in r["tagsEn"] else "portrait"
        clip = dict(url=checked(r["resultUrl"], "img.museaigen.com"),
                    poster=checked(r["coverUrl"], "img.museaigen.com"), **media.get(key, {}))
        # Five listings say 16:9 while both versions of the prompt explicitly request 9:16.
        corrected = r["ratio"] == "16:9" and all("9:16" in r[k] and "16:9" not in r[k] for k in ("promptZh", "promptEn"))
        yield dict(id=key, repo="awesome", category=category, kind=kind, lang="Chinese + English",
                   title=r["titleEn"], zh=r["titleZh"], tags=r["tagsEn"], post=post,
                   author=("@" + urlparse(post).path.split("/")[1]) if post else None,
                   gallery=checked(r["urlEn"], "www.museaigen.com"), source=page("awesome", "README.md"),
                   seconds=timings.get(key), ratio="9:16" if corrected else r["ratio"],
                   ratioSource="prompt" if corrected else None, listedRatio=r["ratio"] if corrected else None,
                   reference=bool(REFERENCE.search(r["promptZh"] + "\n" + r["promptEn"])),
                   media=clip, note=notes.pop(key, None))

    assert not notes

    for key, file, _, refs in examples():
        lines = "#L102-L115" if file == "starter" else "#L55-L64"
        yield dict(id=key, repo="api", category="boyfriend-pov", kind="video", lang="English",
                   title="Five minutes late for coffee", author="apimodels.app", reference=True,
                   source=page("api", SOURCES["api"][file]) + lines, seconds=10, ratio="9:16",
                   refs=[checked(url, "r2.apimodels.app") for url in refs])


def build():
    merges = read("merges.json")
    entries = {v["id"]: {k: val for k, val in v.items() if val is not None and val != []}
               for v in versions()}
    assert len(entries) == 339
    cards = []
    with (DATA / "scenes.tsv").open(encoding="utf-8", newline="") as f:
        for row in DictReader(f, delimiter="\t"):
            key = row["id"]
            group = [entries.pop(x) for x in [key, *merges.pop(key, [])]]
            main = group[0]
            assert all(v["kind"] == main["kind"] for v in group)
            title = {"MV003": main["title"].removesuffix(" A"),
                     "MV205": "Two swordswomen racing through Dunhuang"}.get(key, main["title"])
            assert all(row.values()) and None not in row
            cards.append(dict(id=key, title={"ko": row["title_ko"], "en": title},
                              brief={"ko": row["brief_ko"], "en": row["brief_en"]},
                              kind=main["kind"], category=main["category"],
                              ratio=main.get("ratio"), seconds=main.get("seconds"),
                              reference=any(v["reference"] for v in group), versions=group))
    assert not entries and not merges and len(cards) == 306
    return cards


if __name__ == "__main__":
    cards = build()
    save(DATA / "catalog.json", cards)
    for kind in ("video", "image"):
        group = [c for c in cards if c["kind"] == kind]
        clips = [v["media"] for c in group for v in c["versions"] if v.get("media")]
        matched = sum(any(v.get("media") and not v["media"].get("related") for v in c["versions"])
                      for c in group)
        print(f"{kind}: {len(group)} scenes, {matched} with direct results, "
              f"{len(clips)} media records, {len({m['url'] for m in clips})} unique URLs")
