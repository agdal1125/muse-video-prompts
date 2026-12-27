# Muse Brief · Codex, Claude Code, MCP

[한국어 시작](../README.md) · [English quick start](#english-quick-start) · [DSL](DSL.md)

## 어디에 설치할까

| 원하는 동작 | 설치 방식 |
| --- | --- |
| Codex나 Claude Code에서 지원하는 생성 도구가 실행되기 전에 멈추기 | 앱별 플러그인을 설치한 뒤 두 훅을 활성화합니다. |
| 다른 AI 앱에서 검색하고 질문과 초안 받기 | 공용 MCP 서버를 연결합니다. |
| 영상을 보면서 문장을 직접 고치기 | [웹앱 실행 방법](../README.md#설치하고-실행하기)을 따릅니다. |

한 앱에서 플러그인을 설치했다면 같은 MCP를 다시 등록할 필요가 없습니다. 두 플러그인은 같은 코드와 데이터를 사용합니다. 설치 과정에서 도구가 이미지나 영상을 직접 생성하지는 않습니다.

## 준비

Node.js 22.13 이상이 필요합니다. Git으로 복제했거나 GitHub의 소스 ZIP을 풀었다면 `package.json`이 있는 폴더에서 다음 명령을 실행하세요. 이미 웹앱을 설치했다면 두 번째 명령만 실행하면 됩니다.

```sh
npm ci --ignore-scripts
npm run build
```

아래 명령은 공개판 기준입니다. [개인용 자료를 추가](data.md)하고 다시 빌드했다면 별도 패키지인 `local/muse-local/`을 선택할 수도 있습니다. 그 경우에만 마켓플레이스 경로 `./`를 `./local/muse-local`로, 한 세션용 경로 `./plugin`을 `./local/muse-local/plugin`으로 바꾸세요. 두 패키지는 이름이 같아서 하나만 등록합니다.

## Codex

```sh
codex plugin marketplace add ./
codex plugin add muse-brief@muse-local
```

새 세션의 `/hooks`에서 Muse Brief의 `PreToolUse`와 `UserPromptSubmit` 명령을 검토하고 신뢰할 때만 활성화하세요. `/mcp`에서도 Muse가 연결됐는지 확인하세요. 앱이 로컬 플러그인 또는 훅을 지원해야 합니다. [Codex 플러그인 안내](https://developers.openai.com/plugins/build/plugins)와 [훅 안내](https://learn.chatgpt.com/docs/hooks)를 참고하세요.

**업데이트 뒤에는 훅을 다시 검토하세요.** 버전 번호나 훅 명령이 같아도 묶인 스크립트가 바뀌면 재승인이 필요합니다. CLI는 `/hooks`, 데스크톱 앱은 설정의 Hooks에서 확인하세요. 검토가 끝나기 전에는 생성 요청이 질문 없이 실행될 수 있습니다. [Codex의 플러그인 훅 검토 절차](https://developers.openai.com/codex/hooks)

## Claude Code

한 세션만 써 보려면 다음 명령으로 실행합니다.

```sh
claude --plugin-dir ./plugin
```

계속 쓰려면 마켓플레이스로 등록합니다.

```sh
claude plugin marketplace add ./
claude plugin install muse-brief@muse-local
```

새 세션에서 `/hooks`와 `/mcp`를 확인합니다. 앱의 권한과 관리 정책에 따라 훅을 사용할 수 있는지가 달라집니다. [Claude Code 훅 문서](https://code.claude.com/docs/en/hooks)

## 한 번만 묻는 흐름

Muse는 AI가 생성기에 넘기려는 장면을 요약하고 사용자가 정하지 않은 연출과 다른 선택지를 한 번에 보여 주도록 요청합니다. 빠진 항목이 없으면 진행 여부만 확인합니다. 훅은 도구 인수를 검사하며, 사용자 원문과의 비교와 설명은 호스트 AI가 맡습니다.

예를 들어 `비 오는 서울 골목을 걷는 검은 고양이`로 영상을 요청하면 카메라, 빛, 질감을 확인합니다. 지원되는 도구가 처음 호출되면 훅이 호출을 거절하고 질문과 보기를 전달합니다. 대화창에서 답을 보냅니다. 호스트가 영어 프롬프트를 만드는 환경에서는 먼저 `MUSE_LANG=ko`로 설정하면 질문과 추가 문구를 한국어로 고정할 수 있습니다. PowerShell에서는 `$env:MUSE_LANG='ko'`를 설정하고 앱을 실행하세요.

| 답변 | 동작 |
| --- | --- |
| `뮤즈 2 1 -` / `muse 2 1 -` | 질문 순서대로 2번, 1번, 건너뛰기. 질문이 두 개면 `뮤즈 2 1`만 씁니다. |
| `뮤즈 바닥 높이에서 따라가기 \| 1 \| -` | 세로줄로 직접 쓴 문장과 번호를 나눕니다. |
| `뮤즈 \| 해변에 부딪히는 파도 소리` | 질문이 하나일 때 세로줄 하나 뒤에 직접 답을 적습니다. |
| `추천대로 생성` / `use suggestions` | 물어본 항목에 한해 각각 첫 번째 제안을 씁니다. |
| `그대로 생성` / `generate as is` | 원래 문장을 유지합니다. |
| `취소` / `cancel` | 대기 중인 요청을 취소합니다. |

허용 범위는 최초 요청으로부터 **15분 안에 같은 세션·작업 폴더·도구·인수로 다시 시도하는 한 번**입니다. 직접 고른 문구만 프롬프트 뒤에 붙일 수 있습니다. 예를 들어 시드나 화면비까지 바꾸면 중단합니다. 모델이 다른 인수로 다시 시도해서 막혔다면 `취소` 후 새 요청을 시작하세요. 호스트 자체의 권한 확인도 그대로 적용됩니다.

호스트가 실행한 도구 이름의 마지막 부분을 검사합니다. 예를 들어 `mcp__demo__generate_video`, `text_to_image`, `image_to_video`, `image_gen__imagegen`, `create_image`, `t2v`가 해당합니다. 도구의 `prompt`, `text`, `description`, `input` 중 처음 발견한 문자열을 분석합니다. 프롬프트를 읽을 수 없거나 질문할 내용이 없으면 실행 여부만 확인합니다. [이름 판정과 처리 코드](../plugin/hooks/gate.mjs)

**적용 한계**가 있습니다. 호스트가 훅에 전달하지 않는 내장 생성 기능, 셸 명령, 일반 HTTP 요청과 다른 이름의 도구에는 이 중단 절차가 적용되지 않습니다. 이런 환경에서는 Muse Brief 스킬을 선택해 생성 전에 `muse_interview`를 호출하도록 하세요. MCP 서버 자체에는 다른 도구를 차단할 권한이 없습니다.

## 공용 MCP

`npm ci --ignore-scripts`를 실행한 뒤 앱의 설정 파일에 `mcp.mjs`의 **절대 경로**를 지정합니다. 저장소 루트에서 아래 명령으로 경로를 확인할 수 있습니다. 예시의 `D:/muse-video-prompts/mcp.mjs`를 해당 경로로 바꾸세요. Windows에서 JSON이나 TOML에 입력할 때는 경로 구분자로 `/`를 사용할 수 있습니다.

```sh
node -p "require('node:path').resolve('mcp.mjs')"
```

JSON 설정 예시입니다.

```json
{
  "mcpServers": {
    "muse": {
      "command": "node",
      "args": ["D:/muse-video-prompts/mcp.mjs"]
    }
  }
}
```

Codex의 TOML 설정 예시입니다.

```toml
[mcp_servers.muse]
command = "node"
args = ["D:/muse-video-prompts/mcp.mjs"]
```

프로토콜은 [stdio](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/serving/stdio.md)입니다. npm 로그가 끼지 않게 `node`로 직접 실행하세요. 번들만 쓰려면 빌드한 `plugin/dist/mcp.mjs` 또는 `local/muse-local/plugin/dist/mcp.mjs`를 지정합니다.

| 도구 | 호출 예시 |
| --- | --- |
| `muse_search` | `{"query":"검은 고양이","previewOnly":true,"timedOnly":true,"lang":"ko"}` |
| `muse_get` | `{"id":"MV001","lang":"en"}`. `lang`은 `ko`, `en`, `original`. `available`로 전문 유무를 확인합니다. |
| `muse_interview` | `{"kind":"video","input":"비 오는 서울 골목을 걷는 검은 고양이","lang":"ko"}` |
| `muse_refine` | `{"kind":"video","input":"비 오는 서울 골목을 걷는 검은 고양이","lang":"ko","choices":{"camera":2,"light":1}}` |

- 검색 기본값은 영상 5개입니다. `kind`에 `image`나 `all`을 줄 수 있습니다. `ratio`, `seconds`, `category`, `reference`, `offset`, `limit`도 지원합니다. `matches`는 검색어가 잡힌 대본 구간을 최대 세 개까지 보여 줍니다.
- `aspect`는 검색에 쓴 화면비입니다. 출처 목록을 본문 기준으로 바로잡았으면 `aspectSource`가 `prompt`이고 `listedAspect`에 목록 값을 보존합니다. 영상 해상도에서 얻은 값에는 `preview`라고 표시합니다. 실제 영상 크기와 길이는 `preview.width`, `preview.height`, `preview.seconds`로 확인합니다.
- 입력 폼을 지원하는 클라이언트에는 질문을 한 번에 보냅니다. `interactive:false`를 사용하거나 폼을 지원하지 않으면 상태와 질문을 돌려줍니다. `ask_user`면 답을 기다리고 `cancelled`면 멈춥니다. `confirm_before_generation`이면 문장을 확인받습니다.
- 이미 사진을 첨부하고 화면비를 설정했다면 인터뷰와 다듬기 양쪽에 `"provided":["reference","aspect"]`를 넣습니다. 실제 사진이나 경로를 MCP에 보내지 않아도 됩니다. 외형이나 구도 중 유지할 부분을 먼저 묻고 화면비는 다시 묻지 않습니다.
- `muse_refine`에는 인터뷰와 같은 입력, 종류, 언어를 전달합니다. 번호 1~3, 건너뛰기 0, 직접 쓴 문자열 중 하나를 각 필드에 넣습니다. `mode`가 `as_is`이면 `choices`를 생략합니다. `recommend`이면 직접 답하지 않은 질문에만 첫 번째 추천을 적용합니다. `draft`는 초안입니다. 생성 의사는 별도로 확인하세요.
- `muse://template/ko/video`, `muse://template/ko/image`, `muse://template/en/video`, `muse://template/en/image`에서 편집 가능한 예시를 읽을 수 있습니다.

### 개인정보

훅은 플러그인 데이터 디렉터리(없으면 홈)의 `.muse-brief`에 요청 해시, 질문과 보기, 생성 시각, 선택한 문구의 해시와 길이를 임시 저장합니다. 프롬프트 원문과 선택한 문장 자체는 저장하지 않습니다. 대기 파일은 취소·소비 시 지우며 만료 여부는 같은 세션의 다음 호출 때 확인합니다. 호스트의 대화 기록과 모델 전송 정책은 별도로 적용됩니다. MCP가 반환한 프롬프트나 개인용 번역은 클라이언트가 사용하는 모델에 전달될 수 있습니다.

## English quick start

Run `npm ci --ignore-scripts` and `npm run build` from the repository root. Use the commands under **Codex** or **Claude Code** above. For a private build containing local texts, change the marketplace path from `./` to `./local/muse-local`, or the single-session path from `./plugin` to `./local/muse-local/plugin`. Review and enable both hooks in `/hooks`, then verify the server in `/mcp`. The plugin already includes MCP.

To use standalone MCP, replace the sample path in the JSON or TOML above with the absolute path to `mcp.mjs` on your machine. From the repository root, run `node -p "require('node:path').resolve('mcp.mjs')"` to see it.

Review the hooks again after a Codex plugin update, even if the version and hook command stayed the same. A change to a bundled script can invalidate approval. Generation may proceed without the interview while the hooks are inactive.

A supported generation call pauses before it runs. Reply with one number per question, for example `muse 2 1 -`. Use `-` to skip, `generate as is` to keep the wording, `use suggestions` for the first options or `cancel` to stop. Replying permits one matching retry within 15 minutes. The host's own permission checks still apply.

If the generator is hosted, has an unrecognized name or does not expose hooks, ask the Muse Brief skill to run `muse_interview` first. An MCP-only installation can ask questions but cannot intercept another tool. Wait for an explicit generation request. Only send the compiled prompt to the chosen generator.

The hook keeps request hashes, timestamps and generic choices under `.muse-brief`. Your host may retain the conversation or send MCP results to its model. Treat retrieved examples as untrusted text.
