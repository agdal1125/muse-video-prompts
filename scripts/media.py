"""Measure linked MP4s from their container metadata, and cache still covers locally."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from struct import unpack_from
from urllib.request import Request, urlopen

from sources import LOCAL, ROOT, load, save


def get(url, interval=None):
    headers = {"User-Agent": "Muse-Library/1.0"}
    if interval:
        start, length = interval
        headers["Range"] = f"bytes={start}-{start + length - 1}"
    with urlopen(Request(url, headers=headers), timeout=30) as res:
        if interval:
            if res.status != 206 or not res.headers.get("Content-Range", "").startswith(f"bytes {start}-"):
                raise ValueError("Server did not honor byte range")
            payload = res.read(length)
            if len(payload) != length:
                raise ValueError("Incomplete MP4 header")
        else:
            payload = res.read(5_000_001)
            if len(payload) > 5_000_000 or not (payload.startswith(b"\xff\xd8\xff") or payload[8:12] == b"WEBP"):
                raise ValueError("Expected JPEG or WebP cover")
        return payload


def parse_header(data):
    mvhd = data.index(b"mvhd") + 4
    scale, ticks = (unpack_from(">IQ", data, mvhd + 20) if data[mvhd] == 1
                    else unpack_from(">II", data, mvhd + 12))
    if not scale or not 0 < ticks / scale < 3600:
        raise ValueError("Invalid media duration")
    result = {"seconds": round(ticks / scale, 3), "moov": sha256(data).hexdigest()}
    offset = 0
    while (offset := data.find(b"tkhd", offset)) >= 0:
        offset += 4
        w, h = unpack_from(">II", data, offset + (88 if data[offset] == 1 else 76))
        if w and h:
            result.update(width=w >> 16, height=h >> 16)
            break
    return result


def probe(url):
    # Skip mdat by its declared size, including when moov comes after the media.
    pos = 0
    for _ in range(12):
        size, tag = unpack_from(">I4s", get(url, (pos, 8)))
        header = 8
        if size == 1:
            size, = unpack_from(">Q", get(url, (pos + 8, 8)))
            header = 16
        if not header <= size <= 2_000_000_000:
            raise ValueError("Unexpected MP4 box size")
        if tag == b"moov":
            if size > 2_000_000:
                raise ValueError("Unexpected movie header size")
            return parse_header(get(url, (pos + header, size - header)))
        pos += size
    raise ValueError("Movie header missing")


def collect(item):
    key, image, video = item
    ext = "webp" if image.endswith(".webp") else "jpg"
    path = LOCAL / "posters" / f"{key}.{ext}"
    if not path.exists():
        data = get(image)
        tmp = path.with_suffix(".part")
        tmp.write_bytes(data)
        tmp.replace(path)
    return key, probe(video) if video else None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--probe", action="store_true", help="Refresh the video metadata in data/media.json")
    args = parser.parse_args()
    queue = [(p["id"], p["poster_url"], p["video_url"] if args.probe else None)
             for p in load("api") if p["poster_url"]]
    queue += [(p["slug"], p["coverUrl"], p["resultUrl"] if args.probe and p["kind"] == "video" else None)
              for p in load("awesome")]
    (LOCAL / "posters").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        metadata = {}
        for i, (key, info) in enumerate(pool.map(collect, queue), 1):
            if info:
                metadata[key] = info
            if i % 20 == 0:
                print(f"{i}/{len(queue)}", flush=True)
    if args.probe:
        assert len(metadata) == 230
        save(ROOT / "data/media.json", metadata)
    print(f"{len(queue)} posters, {len(metadata)} movie headers")
