"""Flag possible omissions for review. No model calls and no prompt text in the report."""
from collections import Counter
from decimal import Decimal
import json
import re
from unicodedata import normalize

from translate import ASSET, CACHE, EAST, film_terms, plan, save

KO = re.compile(r"[가-힣]")
EN = re.compile(r"[A-Za-z]")
NUMBER = re.compile(r"\d+(?:\.\d+)?")


def numbers(s):
    # Leave a separator between a circled list index and the start of a time range.
    s = re.sub(r"([①-⑳])", r" \1 ", s)
    return Counter(Decimal(n) for n in NUMBER.findall(normalize("NFKC", s)))


def flag(s, out, lang):
    notes = {}
    count = len((KO if lang == "ko" else EN).findall(out))
    east = len(EAST.findall(s))
    if count < min(8, len(s) // 9) and east + len(EN.findall(s)) > 12:
        notes["language"] = count
    if Counter(ASSET.findall(s)) != Counter(ASSET.findall(out)):
        notes["references"] = True
    prose = ASSET.sub("", out)
    if re.search(r"[一-鿿ぁ-んァ-ヺ]", prose):
        notes["source_script"] = len(EAST.findall(prose))
    ratio = len(out) / len(s)
    low, high = ((.75, 3.2) if lang == "ko" else (1.35, 7)) if east > .35 * len(s) else (.32, 1.6)
    if len(s) >= 70 and not low <= ratio <= high:
        notes["length"] = round(ratio, 3)
    paragraphs = len(re.findall(r"\n\s*\n", s)) - len(re.findall(r"\n\s*\n", out))
    if paragraphs > 0:
        notes["merged_paragraphs"] = paragraphs
    missing = numbers(s) - numbers(out)
    extra = numbers(out) - numbers(s)
    if missing or extra:
        notes["numbers"] = [[str(x) for x in group.elements()] for group in (missing, extra)]
    if re.search(r"(?:as an ai|here is the translation|번역(?:문| 결과)은 다음|다음은 번역|번역해 드리|(.{8,48})\1{3})", out, re.I):
        notes["review"] = True
    return notes


def report(jobs):
    problems, totals, pending = [], Counter(), 0
    for path, (s, lang, key) in jobs.items():
        if not path.exists():
            pending += 1
            continue
        value = json.loads(path.read_text("utf-8"))
        issues = flag(s, film_terms(s, value, lang), lang)
        if issues:
            problems.append(dict(id=key, lang=lang, segment=path.stem, issues=issues))
            totals.update(issues.keys())
    return dict(total=len(jobs), pending=pending, counts=dict(totals), flags=problems)


if __name__ == "__main__":
    _, jobs = plan()
    result = report(jobs)
    save(CACHE / "translation-review.json", result)
    print({k: v for k, v in result.items() if k != "flags"})
