# Muse DSL · 한 장면에서 숏 목록까지

작가가 정한 것만 적습니다. 한 줄로 시작할 때는 평소 쓰던 프롬프트를 그대로 입력하면 됩니다. 여러 조건을 구분하거나 다음 작업에서 다시 쓸 때는 `@muse` 형식을 사용하세요. 이 프로젝트가 정의한 편집 형식이며 생성기에는 컴파일한 일반 문장을 전달합니다.

**English.** Start with ordinary prose or a structured brief. Use `?` for open decisions. The compiler omits open fields, preserves the language of values and renders labels in Korean or English. Send only the compiled wording to a generator. This is a local authoring format.

## 시작 템플릿

```text
@muse video
subject: 물웅덩이에 뜬 초록색 종이배
scene: 비가 갠 골목
action: ?
camera: ?
light: ?
style: ?
aspect: 16:9
duration: 8s
audio: ?
avoid: 글자, 로고
```

```text
@muse image
subject: A green paper boat
scene: A puddle in an alley after rain
reference: ?
lock: ?
props: A single copper-colored leaf
camera: ?
light: ?
style: ?
aspect: 4:3
avoid: Text, logos
```

## 시간을 정할 때

```text
@muse 영상
피사체: 초록색 종이배
배경: 빗물이 고인 골목
유지: 종이배의 모양과 색
카메라: 수면 높이에서 배를 따라간다
조명: 구름 사이로 번지는 오후 햇빛
스타일: 접사 촬영
길이: 8초
프레임률: 24fps
편집: 원테이크
장면 0-3: 빗방울이 하나 떨어져 배가 흔들린다.
장면 3-8: 파문이 배를 낙엽 옆으로 밀어낸다.
소리: 빗방울과 물 흐르는 소리만
```

The equivalent English syntax uses `shot 0-3: A raindrop rocks the boat.` followed by `shot 3-8: A ripple carries it past the leaf.` See [the four working examples](../plugin/lib/templates.mjs) or the MCP resources `muse://template/ko/video`, `muse://template/ko/image`, `muse://template/en/video` and `muse://template/en/image`.

## 필드 · Fields

| Key | 한국어 | 용도 |
| --- | --- | --- |
| `brief` | 요청 | 이미 쓴 문장 전체. 컴파일하면 맨 앞에 그대로 둡니다. |
| `subject` | 피사체 | 중심 인물, 사물, 동물 또는 풍경 |
| `reference` | 참조 | 이미지나 영상의 역할. 파일을 자동으로 읽거나 전송하지 않습니다. |
| `lock` | 유지 | 참조나 앞선 숏과 달라지면 안 되는 부분 |
| `props` | 소품 | 물건의 위치, 모양과 재질 |
| `scene` | 배경 | 장소, 시각, 날씨와 주변 요소 |
| `action` | 동작 | 영상의 변화 또는 한 장에 담길 자세 |
| `camera` | 카메라 | 거리, 각도, 초점, 구도, 움직임 |
| `light` | 조명 | 빛의 방향, 색과 세기 |
| `style` | 스타일 | 매체, 질감, 색감 |
| `aspect` | 화면비 | `16:9`, `9:16`, `2.39:1`처럼 너비와 높이의 비를 지정합니다. |
| `avoid` | 제외 | 피할 요소나 효과 |

### 영상 전용 · Video only

| Key | 한국어 | 용도 |
| --- | --- | --- |
| `duration` | 길이 | 전체 초. `8s`, `2.5초` |
| `fps` | 프레임률 | 초당 프레임 수. `24`, `23.976fps` |
| `tempo` | 박자 | 움직임과 강세의 타이밍 |
| `cut` | 편집 | 컷과 다음 장면의 연결 방식 |
| `shot` | 장면 | 시작과 끝을 초 단위로 쓰는 반복 필드 |
| `dialogue` | 대사 | 말할 사람과 정확한 문구 |
| `audio` | 소리 | 환경음, 효과음 또는 무음 |

## 문법과 검증

- 첫 줄은 `@muse video`, `@muse image`, `@muse 영상` 또는 `@muse 이미지`입니다. 일반 문장은 `brief`에 들어갑니다. 기본 종류는 영상입니다.
- 한 줄에 `키: 값`을 씁니다. 위 표의 영어 키와 한국어 이름을 섞어 쓸 수 있습니다. 이어지는 줄은 공백 두 칸 또는 탭 한 칸으로 들여씁니다. 첫 칸의 `#`은 주석입니다.
- 선택하지 않은 항목은 생략하거나 `?` 하나로 둡니다. 공란과 중복 키는 오류입니다. 예를 들어 `camera`와 `카메라`를 동시에 쓸 수 없습니다. 장면을 설명하는 문구가 하나 이상 있어야 합니다.
- `shot`에만 범위를 씁니다. 소수 초를 허용하며 시작보다 끝이 더 커야 합니다. `-`, `–`, `~`로 구분합니다. 숏이 시간순으로 겹치지 않아야 하며 총 길이를 넘을 수 없습니다. 시간 사이를 비워 둘 수 있습니다. 인터뷰가 빈 구간을 임의로 채우지 않습니다.
- `format`은 주석과 미정인 필드를 뺀 표준 DSL을, `compile`은 생성용 문장을 만듭니다. 외부 서비스의 길이·화면비 제한은 각각 따로 확인하세요. 출력 언어 선택은 기존 대사나 피사체 설명을 자동으로 번역하지 않습니다.

## 질문과 결과

자연어 또는 DSL → `muse_interview` → 사용자 답변 → `muse_refine` 순서로 진행합니다. 답을 받기 전에는 기본값을 채우지 않습니다. `missing`은 단서가 없었던 전체 필드이고 `questions`는 이번에 물어볼 항목만 담습니다. 참조가 있으면 유지할 것부터 확인하고, 일반적인 영상은 동작과 카메라를 우선합니다. 이미지에서는 구도부터 확인합니다. [질문 선택 기준](analysis.md)

다음 예시는 생성 요청 없이 Node.js에서 그대로 실행할 수 있습니다.

```js
import {interview, refine} from './plugin/lib/interview.mjs'

const brief = {kind: 'video', lang: 'ko', input: '비 오는 서울 골목을 걷는 검은 고양이'}
console.log(interview(brief).questions)
// '뮤즈 2 1 -'라고 답한 경우
const draft = refine({...brief, choices: {camera: 2, light: 1}})
console.log(draft.prompt)
console.table(draft.decisions)
```

```text
비 오는 서울 골목을 걷는 검은 고양이
카메라 · 천천히 피사체로 다가가기
조명 · 부드럽게 퍼지는 빛과 옅은 그림자
```

`decisions`에는 적용한 필드, 실제 문구, 선택 주체(`user` 또는 `delegated`), 제시했던 다른 보기(`alternatives`)가 남습니다. `open`은 비워 둔 필드입니다. `mode: "as_is"`는 변경 없이, `mode: "recommend"`는 요청한 경우에만 첫 번째 제안으로 초안을 만듭니다. 웹과 MCP에서 초안을 만드는 것만으로 생성이 승인되지는 않습니다.
