"""Verify the pinned inputs, including examples outside the two data files."""
import ast
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".cache"
LOCAL = ROOT / "local"
SOURCES = json.loads((ROOT / "data/sources.json").read_text("utf-8"))


def fetch(name, relative="data/prompts.json", checksum="sha256"):
    info = SOURCES[name]
    path = CACHE / name / relative
    if path.exists():
        raw = path.read_bytes()
    else:
        url = f"https://raw.githubusercontent.com/{info['repo']}/{info['commit']}/{relative}"
        with urlopen(url, timeout=60) as response:
            raw = response.read(3_000_000)
    if sha256(raw).hexdigest() != info[checksum]:
        raise ValueError(f"Source checksum mismatch: {path}")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    return raw


def load(name):
    data = json.loads(fetch(name))
    return data if name == "api" else data["prompts"]


def examples():
    # Parse the literals without running either generation request.
    code = ast.parse(fetch("api", SOURCES["api"]["starter"], "starterSha256"))
    body = {v.targets[0].id: ast.literal_eval(v.value) for v in ast.walk(code)
            if isinstance(v, ast.Assign) and isinstance(v.targets[0], ast.Name)
            and v.targets[0].id in {"refs", "prompt"}}
    yield "api-cafe-date", "starter", body["prompt"], body["refs"]
    readme = fetch("api", SOURCES["api"]["readme"], "readmeSha256").decode()
    short = json.loads(readme.split("-d '", 1)[1].split("'", 1)[0])
    yield "api-cafe-date-short", "readme", short["prompt"], short["images"]


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", "utf-8", newline="\n")
    temporary.replace(path)


if __name__ == "__main__":
    for name in SOURCES:
        print(name, len(load(name)))
    print("examples", len(list(examples())))
