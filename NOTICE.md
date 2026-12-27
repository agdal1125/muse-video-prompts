# Sources, licenses and attribution · 출처와 권리

## 배포 범위

이 프로젝트에서 작성한 소프트웨어와 예제는 [MIT](LICENSE)를 따릅니다. 데이터 파일에 여러 출처가 섞여 있으므로 전체 자료를 하나의 라이선스로 묶지 않습니다. 카드별 출처는 [목록](data/catalog.json)의 `versions`, 각 파일의 커밋과 체크섬은 [출처 목록](data/sources.json)에 있습니다.

- [apimodels.app](https://apimodels.app/muse-video-prompts)은 [권리 안내](https://github.com/apimodels/muse-video-prompts/blob/50529619391dc575fecd7ea5e4263ee179c703dc/README.md#credits-copyright-and-licence)에서 제목과 분류, 데이터 편집물 등에 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)을 적용합니다. [라이선스 사본](licenses/apimodels-CC-BY-4.0.txt)을 포함했습니다. 개별 창작자의 프롬프트와 미디어는 별도입니다.
- [Muse AI Generator](https://www.museaigen.com)의 [awesome-muse-prompts](https://github.com/museaigen/awesome-muse-prompts/tree/cbd4c448810a842ac4a53b82ef4d82ea5e1816de)는 [MIT](licenses/museaigen-MIT.txt)입니다. 원 저작권 고지를 유지했습니다. 저장소 밖의 게시물이나 외부 호스팅 영상에 관해 개별 창작자의 추가 이용 허락은 확인하지 못했습니다.
- 두 목록을 결합해 중복을 정리하고 한국어 제목과 한영 요약을 썼습니다. 분류, 언어, 일부 길이와 제목을 바로잡고 대본 구간, 검색어, 미리보기의 길이와 해상도를 추가했습니다. 원본에 표시된 작가, 게시물과 재게시 링크는 가능한 범위에서 버전별로 남겼습니다.
- 원문·전체 번역·내려받은 표지·개인용 HTML과 플러그인은 `local/`에 따로 보관합니다. Git 추적에서 제외했습니다. 개인용 파일을 재배포하거나 상업적으로 재사용하려면 각 저작물의 해당 권리를 확인하세요. 번역도 같은 점검 대상입니다. 권리자와 연락할 수 없다고 해서 허락을 받은 것으로 취급하지 않습니다.
- 영상과 고해상도 이미지의 URL은 원래 호스팅 사이트로 연결됩니다. 링크가 사라지거나 바뀔 수 있습니다. 프롬프트나 링크를 실행 명령으로 취급하지 마세요.

## Redistribution notes

New software and example templates use the project [MIT license](LICENSE). Keep the applicable notices, links and indication of changes when sharing the index or a build.

> This index adapts the [apimodels.app Muse Video Prompts collection](https://apimodels.app/muse-video-prompts) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and includes metadata from [Muse AI Generator](https://github.com/museaigen/awesome-muse-prompts) under MIT. We consolidated versions, supplied Korean titles and bilingual descriptions, revised classifications and timings, and added search tags and media metadata.

The repository licenses cover the respective contributions of the publishers. Individual creators may hold separate rights in prompt text and linked media. No blanket permission for third-party material is implied. Check the credited post and applicable terms before reusing it. Private local builds can contain full source text, translations and covers. Keep them out of public releases unless you have the necessary rights.

## Other software

- The web app embeds the original Pretendard Variable 1.3.9 font by [orioncactus](https://github.com/orioncactus/pretendard), licensed under [SIL OFL 1.1](licenses/Pretendard-OFL.txt).
- The bundled MCP server includes its dependencies' license texts under `plugin/dist/NOTICES.txt` after building. The app's **Sources & licenses** panel contains the editorial, project and font notices.
- Local translation used [Tencent Hy-MT3 1.8B](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) through [llama.cpp](https://github.com/ggml-org/llama.cpp). Model weights and the translation engine are excluded from project distributions.
