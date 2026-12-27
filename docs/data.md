# 데이터 만들기 · Rebuilding the data

Node.js 22.13 이상과 Python 3.10 이상을 사용합니다. Python 스크립트는 표준 라이브러리만 씁니다. 아래 명령은 저장소 루트에서 실행합니다. Windows에서 Python 실행 이름이 `py`라면 `python` 자리에 `py -3`을 쓰세요.

## 세 가지 구성

| 범위 | 추가 작업 | 결과 |
| --- | --- | --- |
| Git 기본판 | `npm ci --ignore-scripts`, `npm run build` | 305개 한영 요약, 339개 버전의 출처, 검색어, 시간 정보, 원격 미리보기 |
| 원문·표지 추가 | 아래의 원문 추출과 표지 수집 후 빌드 | 원문 검색, 출처가 제공한 영문, 로컬 표지 |
| 번역 추가 | 아래의 로컬 번역 후 빌드 | 원문과 한영 전문, 개인용 HTML과 플러그인 |

`local/`과 `.cache/`는 Git에서 제외합니다. `local/Muse.html` 안에는 빌드 시점에 사용 가능한 텍스트와 표지의 **사본**이 들어갑니다. 공유용 검색 화면은 `npm run build:public`으로 만듭니다. 이때 생성하는 `local/Muse-public.html`은 `MUSE_TEXTS`를 포함해 로컬 전문과 표지를 읽지 않습니다. [이용 조건](../NOTICE.md)을 검토하세요.

## 원문과 미리보기

```sh
npm ci --ignore-scripts
python scripts/sources.py
npm run catalog
npm run analyze
python scripts/media.py
npm run build
```

1. `scripts/sources.py`가 [고정된 커밋](../data/sources.json)의 JSON 두 개와 예제 파일 두 개를 읽습니다. 처음에만 GitHub로 요청하고 SHA-256을 검증합니다. 예제의 문자열만 추출합니다. 예제 스크립트와 API 요청은 실행하지 않습니다.
2. `npm run catalog`가 `data/scenes.tsv`의 제목·요약, 수동 검토한 `merges.json`과 `timings.json`, 측정한 `media.json`을 결합합니다. `catalog.json`은 생성 결과물입니다. 수정할 때는 위 입력 파일을 먼저 고칩니다.
3. `npm run analyze`는 `python scripts/translate.py --originals`로 `local/originals.json`을 만들고, 모든 버전의 `moments.json`과 `analysis.json`을 다시 계산합니다. 구간의 한영 제목은 `data/captions.json`에 대표 ID와 시작·종료 시각별로 작성했습니다. 같은 동작과 시각을 공유하는 다른 버전도 해당 제목을 씁니다. 시간을 수정했다면 제목의 키도 고친 뒤 `npm test`로 확인하세요.
4. `python scripts/media.py`는 표지 242건을 `local/posters/`에 보관합니다. 저장해 둔 파일은 건너뜁니다. 영상 파일은 원래 주소에서 재생합니다. `--probe`를 붙이면 MP4 헤더를 지정 범위만 읽어 `data/media.json`을 갱신합니다. 이때는 `npm run catalog`를 다시 실행합니다. 외부 호스트가 바이트 범위 요청을 거부하면 측정을 중단합니다.
5. `npm run build`가 `local/Muse.html`과 `plugin/dist/mcp.mjs`를 만듭니다. 개인용 텍스트가 있으면 `local/muse-local/`에도 별도 패키지를 만듭니다. `npm start`는 실행 시점의 자료로 페이지를 구성합니다.

텍스트를 읽는 순서는 `MUSE_TEXTS`가 가리키는 파일, `local/prompts.json`, `local/originals.json`, 번들 옆의 `prompts.json`입니다. 어느 것도 없으면 Git 기본판을 사용합니다. 로컬 파일은 출처 ID를 키로 하고 `original`과 사용 가능한 `ko`, `en`을 값으로 둡니다. `sourceEn`은 출처가 제공한 짧은 영문이나 교정 전의 영문, `raw`는 정리 전 문장입니다.

## 기기 안에서 한영 번역하기

이 작업 폴더의 교정본은 `local/edits.json`에 있습니다. 다른 컴퓨터에서 같은 전문을 사용하려면 `local/prompts.json`을 개인용으로 옮기고 교정본도 함께 백업하세요. 고정된 출처와 교정본이 있으면 `python scripts/translate.py --check`에서 남은 조각이 0개인지 확인한 후 `python scripts/translate.py`와 `npm run build`만 실행하면 됩니다. Git으로 복제한 저장소에는 개인용 파일이 없습니다.

이미 `local/prompts.json`이 있으면 다시 번역할 필요가 없습니다. 이 단계만 [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13726)의 `llama-server`와 [Hy-MT3 1.8B GGUF](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/tree/02969629feae5b30a9c084179517a5de188f8862)가 필요합니다. 사용한 모델은 `Hy-MT3-1.8B-Q8_0.gguf`입니다. 파일의 SHA-256은 `03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8`입니다. 모델과 런타임은 배포본에 넣지 않았습니다.

아래 예시는 PowerShell용입니다. 서버 실행 파일을 PATH에서 찾을 수 있고 모델을 `.cache/hy3.gguf`로 저장했다고 가정합니다. 전용 로컬 키를 처음 한 번만 만드세요.

```powershell
Get-FileHash -Algorithm SHA256 .cache/hy3.gguf
if (-not (Test-Path .cache/mt.key)) {
  python -c "import secrets; print(secrets.token_urlsafe(32))" | Set-Content -Encoding ascii .cache/mt.key
}
llama-server -m .cache/hy3.gguf -c 20480 -np 8 -ctk q8_0 -ctv q8_0 -fa on --host 127.0.0.1 --port 18742 --api-key-file .cache/mt.key --no-ui
```

모델이 준비된 다음 두 번째 터미널에서 실행합니다. 첫 명령의 `status`가 `ok`인지 확인합니다.

```powershell
Invoke-RestMethod http://127.0.0.1:18742/health
$env:MUSE_MT_KEY = (Get-Content .cache/mt.key -Raw).Trim()
python scripts/translate.py --check
python scripts/translate.py --workers 8 --port 18742
python scripts/review.py
npm run build
```

- `--check`는 원문과 기존 번역을 대조해 남은 조각 수를 알려 줍니다. `--workers`는 서버의 동시 처리 수 이하로 설정합니다. 메모리가 부족하면 두 숫자를 낮추되 한 작업당 문맥을 2,560토큰 이상으로 잡습니다.
- 번역은 `127.0.0.1`에만 요청합니다. 대상 언어와 원문 조각의 해시로 `.cache/mt/`에 저장하므로 중단 뒤 같은 명령으로 이어갈 수 있습니다. 번역 모델이나 지침을 바꿨다면 기존 캐시를 별도로 보관하고 새 캐시로 시작하세요.
- 원문이 영어이거나 충분한 영어 버전이 이미 있으면 재사용합니다. 공백과 줄바꿈을 정리한 뒤 원문이 완전히 같으면 한쪽에만 있는 한영 전문도 공유합니다. 각 버전에 이미 있는 원문과 교정본은 유지합니다. 영어판이 특히 짧은 다섯 버전은 중국어 원문에서 다시 번역하고 출처의 영어 발췌도 남깁니다.
- `scripts/review.py`는 기계 번역 조각에서 언어, 숫자, 길이, 반복, 합쳐진 문단과 `@图3` 같은 참조 기호가 바뀌었는지 확인해 `.cache/translation-review.json`에 검토 후보를 기록합니다. ‘첫 번째’가 ‘1번’으로 바뀌는 식의 정상적인 차이도 잡힙니다. 발화 원문, 시간, 숫자, 참조 이미지 번호, 부정 표현은 직접 확인하세요.
- 직접 고친 전문은 `local/edits.json`에 `{"MV001":{"ko":"교정한 한국어 전문"}}`과 같은 형태로 넣습니다. `ko`와 `en`만 허용합니다. `python scripts/translate.py`로 다시 합치고 빌드합니다. 남은 조각이 0개면 서버를 켜지 않아도 됩니다. 개인 교정본은 Git에 포함하지 않습니다. 번역 결과는 기기 및 실행 조건에 따라 달라질 수 있습니다.
- 모델을 사용하지 않는 경우에도 같은 구조로 직접 번역을 추가할 수 있습니다. 원문이 중간에 끊겼다면 없는 내용을 상상해 채우지 마세요.

## 검증

```sh
npm test
python -m unittest discover -s test
npm run build
```

JS 테스트는 원문이나 번역본이 있으면 해당 파일도 확인합니다. 양쪽 번역이 있을 때는 모든 구간의 시작과 끝을 원문과 대조합니다. 시간 표시가 빠져 테스트가 실패하면 `local/edits.json`에서 해당 버전의 번역을 고치고 다시 합치세요. Python의 전체 출처 대조는 `npm run analyze` 이후 활성화됩니다. Git 기본판의 테스트에는 모델이나 외부 영상이 필요하지 않습니다.

### English summary

Start with `npm ci --ignore-scripts`. Run `npm run catalog` and `npm run analyze` to rebuild the pinned index, source texts, cue tags and field counts. Run `python scripts/media.py` to cache covers. Add `--probe` only to remeasure remote MP4 metadata, then rebuild the catalog. Use `npm run build` for the standalone page and plugin.

To regenerate full private translations, use the local model and server commands above. `python scripts/translate.py --check` counts pending chunks. Re-running translation resumes from the cache. Use `local/edits.json` for per-ID `ko` or `en` overrides. Review machine translations against the original before production use. Run `npm test` and `python -m unittest discover -s test` to check the build. Keep `local/` and `.cache/` out of releases.
