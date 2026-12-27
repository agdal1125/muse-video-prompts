# Muse · Video prompt library

[한국어](README.md) · [Plugins & MCP](docs/plugins.md) · [Muse DSL](docs/DSL.md) · [Analysis](docs/analysis.md) · [Rights](NOTICE.md)

Find a scene, jump to a moment in its script and adapt the prompt. Muse Brief asks up to three questions about missing creative decisions before generation. Each decision keeps its alternatives.

## Try it

Open `local/Muse.html` if you already have a local build. If you received the public ZIP, extract it and open `Muse-public.html`. From a new checkout, run these commands at the project root with Node.js 22.13 or later.

```sh
npm ci --ignore-scripts
npm start
```

Open [the library](http://127.0.0.1:4371/) and select **EN**. Press `/` and search for **black cat**. Open `MV001`, type **wink** in **Find a cue**, then click the 1.5-second cue. Choose **Refine** to edit the prompt or start from your own idea. Review, skip or write in answers. Copy the plain prompt for your generator or the DSL for later editing.

In a full-text build, selecting a cue also highlights its timestamp in the prompt. Switch between Korean, English and the source to compare the same passage. Text navigation works even if the video is missing or unavailable.

- 293 video scenes and 12 stills, consolidated from 339 source versions. Switch versions to compare credits and results.
- 202 video scenes have direct preview links. Two other scenes have related media only. All 12 stills link to results.
- 1,550 script cues with searchable Korean and English labels across 183 primary video prompts. 118 have both cues and direct previews. Timestamps come from the writer's instructions and may differ from events in the generated clip.
- All 305 cards include original Korean and English short adaptations, source credits and links. Full texts, translations and cached covers are local additions. See [data and rebuild instructions](docs/data.md).

Playback contacts the original media host. A build without cached covers also requests those covers. Search and editing run locally. No generation API key is required.

## Interview before generation

Run `npm run build`, then follow the [Codex, Claude Code or shared MCP guide](docs/plugins.md). The local plugin can pause supported tool calls. MCP clients can use `muse_interview` and `muse_refine` in conversation. Neither tool generates media or grants permission.

For three questions, `muse 2 1 -` chooses the second option, the first option and a skip. You can also reply `generate as is`, `use suggestions` or `cancel`. Review the additions and alternatives before reusing the draft.

Run `npm test` for the catalog, DSL, hooks and MCP tests.

For sharing the search index, run `npm run build:public`. The resulting `local/Muse-public.html` contains bilingual short prompts, cue labels, links and credits. It excludes private texts and saved covers, and loads covers from their original hosts. The regular `local/Muse.html` can contain the full private layer.

## Credits

We merged the collections, grouped duplicates and added bilingual adaptations, labels and script cues. [apimodels.app](https://apimodels.app/muse-video-prompts) licenses its editorial material under [CC BY 4.0](licenses/apimodels-CC-BY-4.0.txt). [Muse AI Generator](https://github.com/museaigen/awesome-muse-prompts) uses [MIT](licenses/museaigen-MIT.txt). New code is [MIT](LICENSE). Check the [separate terms](NOTICE.md) for the individual prompts, translations and media before redistribution or commercial use.
