# Muse Video Prompts

[English](README.en.md) · [플러그인과 MCP](docs/plugins.md) · [Muse DSL](docs/DSL.md) · [데이터 분석](docs/analysis.md) · [출처와 이용 조건](NOTICE.md)

**한국어와 영어로 영상 속 장면을 찾고 프롬프트를 다듬는 로컬 도구입니다.** 영상 293개와 이미지 12개의 한영 요약과 출처를 제공합니다. 예를 들어 `윙크`를 검색하면 대본에서 그 동작이 시작되는 시간을 찾고, 미리보기가 있으면 그 지점부터 재생할 수 있습니다.

웹 편집기와 **Muse Brief** 플러그인은 사용자가 이미 정한 조건을 유지하고 빠진 연출을 한 번에 최대 세 가지만 묻습니다. 답을 고르면 초안에 추가한 내용과 다른 선택지도 함께 보여 줍니다.

## 설치하고 실행하기

[Node.js](https://nodejs.org/en/download) **22.13 이상**과 npm을 준비하세요. 기본 검색과 편집에는 API 키나 로컬 AI 모델이 필요 없습니다.

```sh
git clone https://github.com/agdal1125/muse-video-prompts.git
cd muse-video-prompts
npm ci --ignore-scripts
npm start
```

브라우저에서 [http://127.0.0.1:4371](http://127.0.0.1:4371/)을 엽니다. 종료할 때는 터미널에서 `Ctrl+C`를 누르세요.

Git을 쓰지 않는다면 [소스 ZIP](https://github.com/agdal1125/muse-video-prompts/archive/refs/heads/main.zip)을 풀고 `package.json`이 있는 폴더에서 마지막 두 명령을 실행하세요. 서버 없이 사용하려면 설치 후 `npm run build:public`을 실행하고 `local/Muse-public.html`을 여세요.

## 장면 찾기

1. 검색창을 클릭하거나 `/`를 누르고 `검은 고양이` 또는 `black cat`을 입력합니다.
2. **오후의 거실, 전신 거울과 검은 고양이**(`MV001`)를 엽니다. **구간 검색**에 `윙크` 또는 `wink`를 입력합니다.
3. **1.5초** 구간을 눌러 재생합니다. **버전**에서 같은 장면의 다른 출처와 결과를 비교합니다.
4. **다듬기**를 누르면 선택한 문장이 편집기에 들어갑니다. 직접 쓴 문장으로 시작할 때는 상단의 **프롬프트 다듬기**를 엽니다.

**미리보기만**을 켜면 직접 재생 링크가 있는 영상만 남습니다. 검색은 대본과 구간 설명을 사용하므로 실제 영상에서 동작이 시작되는 시간과 다를 수 있습니다. 표지와 영상은 원래 호스팅 사이트에서 불러옵니다.

## 프롬프트 다듬기

**영상**을 선택하고 아래 문장을 붙여 넣은 다음 **빠진 내용 확인**을 누르세요.

> 비 오는 서울 골목을 걷는 검은 고양이

피사체와 배경, 동작은 이미 정했습니다. 카메라는 두 번째 보기, 조명은 첫 번째 보기를 고르고 질감은 비운 채 **초안 보기**를 누르면 다음 문장이 만들어집니다.

```text
비 오는 서울 골목을 걷는 검은 고양이
카메라 · 천천히 피사체로 다가가기
조명 · 부드럽게 퍼지는 빛과 옅은 그림자
```

![검은 고양이 장면에서 카메라와 조명을 선택하고 질감은 비워 둔 Muse 편집기](docs/brief-ko.png)

**결정과 다른 선택지**에서 추가된 문구와 나머지 보기를 확인하세요. **프롬프트 복사**는 생성기에 붙여 넣을 문장을, **DSL**은 다시 편집할 형식을 복사합니다. 웹 편집기는 이미지나 영상을 생성하지 않습니다.

<details>
<summary>같은 장면을 Muse DSL로 작성하기</summary>

```text
@muse video
subject: 검은 고양이
scene: 비 오는 서울 골목
action: 걷는다
camera: ?
light: ?
style: ?
```

`?`는 아직 정하지 않은 항목입니다. `@muse image`는 정지 이미지에 사용합니다. 시간대별 동작을 정하려면 [DSL 문법과 예시](docs/DSL.md)를 참고하세요.

</details>

## Codex와 Claude Code에서 생성 전에 묻기

저장소 루트에서 `npm run build`를 한 번 실행한 뒤 사용하는 앱에 맞춰 설치하세요. 플러그인에는 공용 MCP 서버가 포함됩니다.

**Codex**

```sh
codex plugin marketplace add ./
codex plugin add muse-brief@muse-local
```

**Claude Code**에서 한 세션만 사용하려면 `claude --plugin-dir ./plugin`으로 시작하세요. 계속 사용하려면 다음 명령으로 설치합니다.

```sh
claude plugin marketplace add ./
claude plugin install muse-brief@muse-local
```

새 세션에서 `/hooks`로 `PreToolUse`와 `UserPromptSubmit`을 검토하고, `/mcp`에서 Muse 연결을 확인하세요. Codex는 플러그인 업데이트 후 훅 재승인이 필요할 수 있습니다.

지원하는 생성 도구가 실행되기 직전에 질문이 나옵니다. 위 예시에서 **`뮤즈 2 1 -`**는 카메라 2번, 조명 1번, 질감 건너뛰기를 뜻합니다. `그대로 생성`, `추천대로 생성`, `취소`도 가능합니다. 실제 생성은 연결한 도구가 담당합니다.

**공용 MCP만 사용하려면** 앱의 stdio 설정에 실행 명령 `node`와 인수로 이 저장소의 `mcp.mjs` 절대 경로를 등록하세요. `muse_search`와 `muse_get`으로 찾고, `muse_interview`와 `muse_refine`으로 다듬습니다. MCP 단독 연결이나 훅이 적용되지 않는 생성 도구에서는 자동으로 멈추지 않으므로 대화에서 먼저 인터뷰를 요청하세요. [설정 예시와 지원 범위](docs/plugins.md)

## 수록 범위

두 컬렉션에서 가져온 339개 버전을 **영상 293개와 이미지 12개**로 정리했습니다. 겹치는 34개 항목은 같은 카드에서 출처별로 열 수 있습니다.

| 찾을 수 있는 자료 | 수록 범위 |
| --- | --- |
| 미리보기 | 영상 202개에 직접 재생 링크, 이미지 12개에 결과 링크 |
| 대본 구간 | 영상 183개에 한영 구간명 1,550개 |
| 구간별 재생 | 영상 118개에 대본 구간과 재생 링크가 모두 있음 |

공개 저장소에는 직접 쓴 한영 요약, 구간명, 검색 색인, 출처와 미리보기 링크가 들어 있습니다. 원문과 전체 번역, 저장한 표지는 개인용 `local/`에 따로 둡니다. [자료 추가와 테스트 방법](docs/data.md) · [중복 정리와 분석 기준](docs/analysis.md)

## 크레딧과 라이선스

| 참고한 프롬프트 컬렉션 | 반영한 자료 | 이용 조건 |
| --- | --- | --- |
| [apimodels/muse-video-prompts](https://github.com/apimodels/muse-video-prompts) · [apimodels.app](https://apimodels.app/muse-video-prompts) | 영상 205개와 코드·문서의 예제 2개 | 편집 자료 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko) |
| [museaigen/awesome-muse-prompts](https://github.com/museaigen/awesome-muse-prompts) · [Muse AI Generator](https://www.museaigen.com) | 영상 120개와 이미지 12개 | 저장소 [MIT](licenses/museaigen-MIT.txt) |

두 목록을 합쳐 중복을 묶고 제목과 분류를 정리했습니다. 한국어 제목, 한영 요약, 대본 구간과 검색 태그를 추가했습니다. 각 카드에서 원작자와 게시물 링크를 확인할 수 있습니다.

- **서버와 빌드**에 [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [Zod](https://github.com/colinhacks/zod), [esbuild](https://github.com/evanw/esbuild)를 사용했습니다.
- **화면 글꼴**은 [orioncactus의 Pretendard](https://github.com/orioncactus/pretendard)입니다. [SIL OFL 1.1](licenses/Pretendard-OFL.txt)을 따릅니다.
- **중복 후보를 찾을 때** [Multilingual E5](https://arxiv.org/abs/2402.05672)와 [ONNX Runtime](https://github.com/microsoft/onnxruntime)을 사용했습니다. 검토를 마친 [병합 목록](data/merges.json)을 제공하므로 설치할 때 이 도구들은 필요 없습니다.
- **개인용 번역 초안**에는 [Tencent Hy-MT3](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF)와 [llama.cpp](https://github.com/ggml-org/llama.cpp)를 사용했습니다.

이 프로젝트에서 작성한 코드와 예제는 [MIT](LICENSE)입니다. 개별 창작자의 프롬프트, 번역, 이미지와 영상은 재배포나 상업적 이용 전에 [출처별 권리 안내](NOTICE.md)와 원본 게시물의 조건을 확인하세요.
