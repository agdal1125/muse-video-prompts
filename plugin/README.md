# Muse Brief

Muse Brief searches a bilingual library and catches missing details before image or video generation. Install the built plugin in Codex or Claude Code with Node.js 22.13 or later. The shared MCP server runs locally over standard input and output. It makes no model requests and sends no images or video.

로컬 패키지를 설치한 뒤 훅을 신뢰하도록 설정하세요. 연결된 생성 도구가 실행되기 전에 최대 세 가지를 묻습니다. 예를 들어 `뮤즈 2 1 -`는 첫 질문의 두 번째 보기, 다음 질문의 첫 번째 보기를 고르고 마지막 항목은 비웁니다. `추천대로 생성`, `그대로 생성`, `취소`도 쓸 수 있습니다. 실제 생성은 연결한 도구가 담당합니다.

## Use

After adding the built directory as a local marketplace, install with `codex plugin add muse-brief@muse-local` or in Claude Code with `/plugin install muse-brief@muse-local`. Enable and review the hooks in the host.

Ask for a scene or choose the Muse Brief skill. In a supported local or MCP generation call, the plugin pauses for up to three choices. Reply with `muse 2 1 -` for three questions, or use the matching number of answers. Use `generate as is` to leave the brief alone, `use suggestions` to apply the first choices, or `cancel`. The answer is good for one matching retry in this session within 15 minutes. Host permissions still apply. Unsupported or hosted tools rely on the skill's conversation.

The MCP tools are `muse_search`, `muse_get`, `muse_interview` and `muse_refine`. The plugin does not record raw prompts in its hook state. Session files contain a request hash, question options and an expiry timestamp. The public package uses bilingual short prompts. A build with private source text must stay local.

Editorial metadata is adapted from [apimodels.app](https://apimodels.app/muse-video-prompts) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Muse AI Generator](https://github.com/museaigen/awesome-muse-prompts) supplies additional metadata under MIT. We grouped duplicates and added categories, translations, script cues and short adaptations. Creator rights in prompts and media remain separate. The build writes the license texts to `dist/NOTICES.txt` in the plugin folder.
