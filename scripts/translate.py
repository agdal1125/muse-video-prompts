"""Build the private bilingual text layer using a local Hy-MT3 llama-server."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
import json
import os
import re
from urllib.request import Request, urlopen

from sources import CACHE, LOCAL, examples, load, save

TERMS = {
    "仰拍": ("아래에서 올려다보는 로우 앵글", "low angle looking up"),
    "俯拍": ("위에서 내려다보는 하이 앵글", "high angle looking down"),
    "甩镜": ("휩팬", "whip pan"), "硬切": ("하드 컷", "hard cut"),
    "大头照": ("얼굴 클로즈업 사진", "headshot"), "比耶": ("손가락으로 V 그리기", "make a peace sign"),
    "小红书": ("샤오홍슈", "Xiaohongshu"), "抖音": ("더우인", "Douyin"),
    "三视图": ("정면·측면·후면 설정화", "three-view sheet"), "比心": ("손으로 하트 만들기", "make a heart gesture"),
    "林晚棠": ("린완탕", "Lin Wantang"), "冰茶": ("빙차", "Bingcha"),
    "文生视频": ("텍스트로 영상 생성", "text-to-video"), "图生视频": ("이미지로 영상 생성", "image-to-video"),
    "磨皮": ("피부 보정", "skin smoothing"), "美颜": ("뷰티 필터", "beauty filter"),
    "中近景": ("미디엄 클로즈업", "medium close-up"), "远景": ("원경", "long shot"),
    "男友视角": ("남자친구 시점", "boyfriend POV"), "低机位": ("낮은 카메라 위치", "low camera position"),
    "逆光": ("역광", "backlighting"), "补光": ("보조광", "fill light"),
    "黑猫": ("검은 고양이", "black cat"), "吐司": ("식빵", "toast"),
    "前置": ("전면", "front-facing"), "做鬼脸": ("우스꽝스러운 표정 짓기", "make funny faces"),
    "画质": ("화질", "image quality"), "长镜头": ("롱테이크", "long take"),
    "梵高": ("반 고흐", "Van Gogh"), "星月夜": ("별이 빛나는 밤", "The Starry Night"),
    "后印象派": ("후기 인상주의", "post-impressionism"), "群青": ("울트라마린", "ultramarine"),
    "横屏": ("가로 화면", "landscape"), "竖屏": ("세로 화면", "portrait orientation"),
    "黑牦牛": ("검은 야크", "black yak"), "落地镜": ("전신 거울", "full-length mirror"),
    "一镜到底": ("원테이크", "one continuous take"), "特写": ("클로즈업", "close-up"),
    "近景": ("근접 숏", "close shot"), "中景": ("미디엄 숏", "medium shot"),
    "全景": ("와이드 샷", "wide shot"), "前置摄像头": ("전면 카메라", "front camera"),
    "负面提示词": ("네거티브 프롬프트", "negative prompt"), "提示词": ("프롬프트", "prompt"),
    "自拍": ("셀카", "selfie"), "手持": ("핸드헬드", "handheld"),
    "写实": ("사실적", "realistic"), "分镜": ("숏 구성", "shot list"),
    "运镜": ("카메라 움직임", "camera movement"), "卡点": ("비트 싱크", "beat sync"),
    "参考图": ("참조 이미지", "reference image"), "水印": ("워터마크", "watermark"),
    "景深": ("피사계 심도", "depth of field"), "转场": ("장면 전환", "transition"),
    "画幅": ("화면비", "aspect ratio"), "画面": ("화면", "frame"),
    "帧率": ("프레임 레이트", "frame rate"), "机位": ("카메라 위치", "camera position"),
}
EAST = re.compile(r"[一-鿿ぁ-ヿ]")
ASSET = re.compile(r"@(图片|图|场景)(\d+|X)")
CONDENSED = {
    "cold-vibe-midnight-selfie-vlog", "late-night-bedtime-selfie",
    "cyber-girlfriend-night-walk-pov", "mall-bestie-mirror-selfie-vlog",
    "seoul-restaurant-candlelight-selfie-vlog",
}


def sources():
    for r in load("api"):
        key, raw = r["id"], r["text"]
        row = {"original": raw}
        if (r["language"] == "English" and key != "MV075") or key == "MV189":
            row["en"] = raw
        if key == "MV021":
            row["original"], row["en"] = map(str.strip, raw.split("English version："))
        if key == "MV092":
            # An unrelated chat transcript and a second copy of MV066 follow the first prompt.
            row["original"] = raw.split("这张也不能直接当参考图用")[0].rstrip()
        if key == "MV205":
            # The first half duplicates MV137. Keep the second scene in this entry.
            row["original"] = raw.split("大漠敦煌→完整提示词：")[1].strip()
        if row["original"] != raw:
            row["raw"] = raw
        yield key, row
    for r in load("awesome"):
        field = "sourceEn" if r["slug"] in CONDENSED else "en"
        yield r["slug"], {"original": r["promptZh"], field: r["promptEn"]}
    for key, _, sample, _ in examples():
        yield key, {"original": sample, "en": sample}


def chunks(s):
    """Stay within the model context. Preserve paragraph breaks between chunks."""
    while s:
        east = len(EAST.findall(s[:1240])) > 65
        limit = 399 if east else 1240
        if len(s) <= limit:
            yield s
            break
        head = s[:limit]
        for pattern in (r"\n\n+", r"\n", r"[。！？]|[.!?]\s", r"[；，、]|\s"):
            stops = [m.end() for m in re.finditer(pattern, head)]
            if stops and stops[-1] >= limit * 0.55:
                cut = stops[-1]
                break
        else:
            cut = limit
        yield s[:cut]
        s = s[cut:]


def instruction(s, lang):
    if len(EAST.findall(s)) > len(s) * .08:
        terms = [f"{k} 翻译成 {v[lang == 'en']}" for k, v in TERMS.items() if k in s][:10]
        ref = "参考下面的翻译：\n" + "\n".join(terms) + "\n" if terms else ""
        target = "韩语" if lang == "ko" else "英语"
        return f"{ref}将以下文本翻译为{target}，注意只需要输出翻译后的结果，不要额外解释：\n\n{s}"
    target = "Korean" if lang == "ko" else "English"
    return f"Translate the following text into {target}. Note that you should only output the translated result without any additional explanation:\n\n{s}"


def translate(s, lang, port, seed=0):
    headers = {"Content-Type": "application/json"}
    if os.getenv("MUSE_MT_KEY"):
        headers["Authorization"] = "Bearer " + os.environ["MUSE_MT_KEY"]
    body = dict(messages=[{"role": "user", "content": instruction(s, lang)}],
                temperature=.4, top_p=.6, top_k=20, repeat_penalty=1.04, seed=seed, max_tokens=1250)
    req = Request(f"http://127.0.0.1:{port}/v1/chat/completions",
                  data=json.dumps(body).encode(), headers=headers)
    with urlopen(req, timeout=1200) as res:
        result = json.load(res)["choices"][0]
    out = result["message"]["content"].strip()
    if result["finish_reason"] != "stop" or not out or re.search(r"(.{16,})\1{3}", out):
        if len(s) < 50:
            raise ValueError("Invalid translation, review the failed segment")
        mid = len(s) // 2
        cut = max(s.rfind(ch, 0, mid + 1) for ch in "\n。.!?， ") + 1
        if cut < mid // 2:
            cut = mid
        return translate(s[:cut], lang, port, 1) + ("\n" if s[cut-1] == "\n" else " ") + translate(s[cut:], lang, port, 1)
    return out


def plan():
    records, jobs = dict(sources()), {}
    edits = LOCAL / "edits.json"
    if edits.exists():
        for key, values in json.loads(edits.read_text("utf-8")).items():
            if any(k not in ("ko", "en") or not isinstance(v, str) or not v.strip() for k, v in values.items()):
                raise ValueError(f"Invalid manual correction: {key}")
            row = records[key]
            if "en" in values and row.get("en") and row["en"] not in (values["en"], row["original"]):
                row["sourceEn"] = row["en"]
            row.update(values)
    # Syndicated posts can replace paragraph breaks with spaces. Never share on a fuzzy match.
    known = {(tuple(row["original"].split()), lang): row[lang]
             for row in records.values() for lang in ("ko", "en") if row.get(lang)}
    for key, row in records.items():
        text = row["original"]
        for lang in ("en", "ko"):
            if row.get(lang):
                continue
            if translation := known.get((tuple(text.split()), lang)):
                row[lang] = translation
                continue
            parts = []
            for segment in chunks(text.replace("\r\n", "\n").replace("\r", "\n").strip()):
                s = segment.strip()
                if not s:
                    continue
                digest = sha256((lang + "\n" + s).encode()).hexdigest()
                path = CACHE / "mt" / f"{digest}.json"
                parts.append((path, "\n" * min(2, len(segment) - len(segment.rstrip("\n"))) or " "))
                jobs.setdefault(path, (s, lang, key))
            row[lang] = parts
    return records, jobs


def film_terms(source, out, lang):
    # Reference handles bind uploaded assets. Only restore handles present in this prompt.
    for ref in ASSET.finditer(source):
        aliases = ("scene|장면|씬" if ref[1] == "场景"
                   else r"(?:reference\s*)?(?:image|picture|figure|photo)|(?:참조\s*)?(?:이미지|사진|그림)")
        out = re.sub(r"@\s*(?:" + aliases + r")\s*" + ref[2] + r"(?!\d)", ref[0], out, flags=re.I)
    if lang == "ko":
        if re.search(r"vlog|视频博客|视频日志", source, re.I):
            out = out.replace("블로그", "브이로그")
        if "鼻梁" in source:
            out = (out.replace("코골기", "콧대").replace("코골은", "콧대는").replace("코골과", "콧대와")
                   .replace("코골까지", "콧대까지").replace("코골이가 곧고", "콧대가 곧고"))
        if "五官" in source or "facial features" in source.lower():
            out = re.sub(r"안면 구성(?: 요소)?|얼굴 구성 요소", "이목구비", out)
        if "丸子头" in source:
            out = re.sub(r"(?:마루코우|마르코) (?:머리|헤어스타일)", "올림머리", out)
        if "bokeh" in source.lower() or "散景" in source:
            out = out.replace("부코 효과", "보케 효과")
        if "半身" in source:
            out = out.replace("에서의半身", "에서 찍은 상반신").replace("半身", "상반신")
        if "网红" in source:
            out = out.replace("网红", "인플루언서")
        if "暧昧" in source:
            out = (out.replace("애매한", "묘한 설렘이 감도는").replace("애매모호하지만", "설렘이 감돌지만")
                   .replace("애매함을", "설렘을").replace("릴랙스하며 애매모호하게", "편안하면서도 은근히"))
        if "抓拍" in source:
            out = re.sub(r"iPhone (?:일상 (?:셔터 스냅|잡담|순간포착) 스타일|(?:스마트폰 )?(?:생활|일상)의 "
                         r"(?:찍은 순간들?|잡은 장면|찍은 장면))", "iPhone으로 일상을 포착한 듯한 느낌", out)
            out = re.sub(r"진짜 iPhone (?:(?:생활|일상)의 잡은 순간|스마트폰 생활 찍은 스냅)",
                         "아이폰으로 자연스럽게 담은 일상의 한순간", out)
        out = re.sub(r"(?m)^(매개변수|파라미터)[:：]", "영상 설정:", out)
        out = out.replace("환경 동적:", "배경의 움직임:").replace("카메라 언어:", "촬영 방식:")
        if "小红书" in source:
            out = re.sub(r"틱톡/(화이슝|화이룽|허손보)", "더우인/샤오홍슈", out)
        if "三视图" in source:
            out = out.replace("삼각도", "삼면도")
        if "硬切" in source or "hard cut" in source.lower():
            out = out.replace("강제 전환", "하드 컷")
        if "比心" in source:
            out = out.replace("비심의 두 손", "하트를 그리던 두 손")
        if "俯拍" in source:
            out = re.sub(r"높은 각도 (?:상단 촬영|상향 찍기)", "위에서 내려다보는 하이 앵글", out)
        if "仰拍" in source:
            out = out.replace("낮은 각도 위에서 올려", "낮은 각도에서 올려")
        if re.search(r"镜头\s*[1-9一二三四五六七八九十]|shot\s*\d", source, re.I):
            out = re.sub(r"(?:카메라|렌즈|촬영)\s*([1-9]\d?)(?![.\d%]| *(?:초|배|mm|도|x|회|분|프레임))", r"숏 \1", out)
        if re.search(r"\d\s*个镜头", source):
            out = re.sub(r"(\d+개)의 카메라(?: 장면)?", r"\1의 숏", out)
        out = re.sub(r"^중[국문]+어? (?:영상 |비디오 )?프롬프트", "프롬프트", out)
    else:
        out = re.sub(r'(?<=[a-zA-Z])网红', ' influencer', out).replace("网红", "influencer")
        if re.search(r"镜头\s*[1-9一二三四五六七八九十]", source):
            out = re.sub(r"\b(?:Camera|Lens) ([1-9]\d?)\b(?!\.\d| ?(?:seconds?|mm)\b)", r"Shot \1", out, flags=re.I)
    return out


def assemble(records):
    for row in records.values():
        for lang in ("ko", "en"):
            if isinstance(row[lang], list):
                text = "".join(json.loads(path.read_text("utf-8")) + end for path, end in row[lang]).strip()
                row[lang] = film_terms(row["original"], text, lang)
            if not isinstance(row[lang], str) or not row[lang].strip():
                raise ValueError(f"Missing {lang} text")
    save(LOCAL / "prompts.json", records)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--workers", type=int, default=1)
    parser.add_argument("--originals", action="store_true", help="Save only the source texts, no model needed")
    parser.add_argument("--check", action="store_true", help="Report how much work remains without translating")
    args = parser.parse_args()
    if args.originals:
        save(LOCAL / "originals.json", dict(sources()))
        raise SystemExit()
    records, jobs = plan()
    pending = {p: j for p, j in jobs.items() if not p.exists()}
    print(f"{len(records)} sources, {len(jobs)} segments, {len(pending)} pending", flush=True)
    if args.check:
        raise SystemExit()
    with ThreadPoolExecutor(args.workers) as pool:
        work = {pool.submit(translate, s, lang, args.port): p for p, (s, lang, key) in pending.items()}
        for n, future in enumerate(as_completed(work), start=1):
            path = work[future]
            s, lang, key = jobs[path]
            try:
                save(path, future.result())
            except Exception as error:
                print(f"Failed {key} {lang} {path.stem}: {error}", flush=True)
                continue
            print(n, key, lang, path.stem[:12], flush=True)
    if any(not p.exists() for p in jobs):
        raise SystemExit("Some segments failed. Rerun to resume from the cache.")
    assemble(records)
