# Muse Video Prompts

[한국어](README.md) · [Plugins and MCP](docs/plugins.md) · [Muse DSL](docs/DSL.md) · [Corpus analysis](docs/analysis.md) · [Credits and terms](NOTICE.md)

**Find a moment in a video script in English or Korean, preview the clip and adapt the prompt.** The library includes bilingual summaries and source links for 293 video scenes and 12 stills. Search for `wink`, for example, to find the time the writer specified for that gesture. When a preview is available, you can play it from that point.

The web editor and **Muse Brief** plugin keep the constraints you gave them and ask up to three questions about missing details. The draft shows what you added and which alternatives you considered.

## Install and run

Install [Node.js](https://nodejs.org/en/download) **22.13 or later** and npm. Local search and editing work without an API key or AI model.

```sh
git clone https://github.com/agdal1125/muse-video-prompts.git
cd muse-video-prompts
npm ci --ignore-scripts
npm start
```

Open [http://127.0.0.1:4371](http://127.0.0.1:4371/) and select **EN**. Press `Ctrl+C` in the terminal to stop the server.

If you prefer the [source ZIP](https://github.com/agdal1125/muse-video-prompts/archive/refs/heads/main.zip), extract it and run the last two commands in the folder containing `package.json`. To use the library without a server, run `npm run build:public` after installation and open `local/Muse-public.html`.

## Find a scene

1. Click the search bar or press `/` and enter `black cat` or `검은 고양이`.
2. Open **Afternoon at home: floor mirror and black cat** (`MV001`). Type `wink` or `윙크` into **Find a cue**.
3. Click the **1.5s** cue to start playback there. Switch versions to compare the credits and results for this scene.
4. Select **Refine** to send the selected text to the editor. To start from your own idea, select **Refine prompt** at the top of the library.

Turn on **With preview** to find videos with direct playback links. Search uses script cues and descriptions. The actual timing in a generated video may differ. Covers and videos load from their original hosts.

## Refine a prompt

Select **Video**, paste the following line and click **Review details**.

> A black cat walking down a rainy alley in Seoul

The subject, setting and action are already there. Choose the second camera option and the first lighting option. Leave texture open and select **View draft**.

```text
A black cat walking down a rainy alley in Seoul
Camera · Slowly push toward the subject
Lighting · Soft diffused light with subtle shadows
```

![Muse editor with camera movement and lighting selected for the black cat scene, leaving texture open](docs/brief-en.png)

Open **Decisions and alternatives** to review the additions alongside the other options. **Copy prompt** gives you plain text for a generator. **DSL** copies an editable version. The web editor does not generate media.

<details>
<summary>Write the same scene in Muse DSL</summary>

```text
@muse video
subject: A black cat
scene: A rainy alley in Seoul
action: Walking
camera: ?
light: ?
style: ?
```

Use `?` for an open choice and `@muse image` for stills. The [DSL guide](docs/DSL.md) also covers timed shots.

</details>

## Ask before generating in Codex or Claude Code

Run `npm run build` once from the repository root, then install for your host. The plugin includes the MCP server.

**Codex**

```sh
codex plugin marketplace add ./
codex plugin add muse-brief@muse-local
```

**Claude Code** can load the plugin for one session with `claude --plugin-dir ./plugin`. To install it for future sessions, run the following commands.

```sh
claude plugin marketplace add ./
claude plugin install muse-brief@muse-local
```

In a new session, review `PreToolUse` and `UserPromptSubmit` in `/hooks` and check the Muse connection in `/mcp`. Codex may require a fresh hook review after plugin updates.

A supported generation call pauses for your answers. In the cat example, **`muse 2 1 -`** picks camera option 2, lighting option 1 and skips texture. You can also reply `generate as is`, `use suggestions` or `cancel`. Your connected generator performs the actual generation.

**Standalone MCP** clients can run `node` with the absolute path to `mcp.mjs` as its argument over stdio. Use `muse_search` and `muse_get` to explore, then `muse_interview` and `muse_refine` to draft. MCP alone cannot pause a different tool. Ask for the interview first if your generator does not expose a supported hook. See [configuration and coverage](docs/plugins.md).

## What is included

The library groups 339 source versions into **293 video scenes and 12 stills**. The 34 additional versions remain accessible from the corresponding cards.

| Feature | Coverage |
| --- | --- |
| Previews | 202 video scenes with direct playback links and 12 stills with result links |
| Script search | 1,550 bilingual cues across 183 video scenes |
| Timed playback | 118 video scenes with both cues and playback links |

The public repository contains original bilingual summaries, cue labels, a search index, credits and preview links. Source texts, full translations and cached covers stay in `local/` on your machine. [Data setup and tests](docs/data.md) · [Deduplication and analysis](docs/analysis.md)

## Credits and licenses

| Source collection | Material used | Terms |
| --- | --- | --- |
| [apimodels/muse-video-prompts](https://github.com/apimodels/muse-video-prompts) · [apimodels.app](https://apimodels.app/muse-video-prompts) | 205 videos and two examples from the code and documentation | Editorial material under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [museaigen/awesome-muse-prompts](https://github.com/museaigen/awesome-muse-prompts) · [Muse AI Generator](https://www.museaigen.com) | 120 videos and 12 stills | Repository under [MIT](licenses/museaigen-MIT.txt) |

We merged the collections, grouped duplicates, revised titles and categories, and added Korean titles, bilingual summaries, script cues and search tags. Each card links to available creator and post credits.

- **Server and build tools** include the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), [Zod](https://github.com/colinhacks/zod) and [esbuild](https://github.com/evanw/esbuild).
- **Typography** uses [Pretendard by orioncactus](https://github.com/orioncactus/pretendard) under [SIL OFL 1.1](licenses/Pretendard-OFL.txt).
- **Duplicate review** used [Multilingual E5](https://arxiv.org/abs/2402.05672) and [ONNX Runtime](https://github.com/microsoft/onnxruntime) to find candidates. The [reviewed groups](data/merges.json) ship with the repository, so you can skip these tools when installing.
- **Local translation drafts** used [Tencent Hy-MT3](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) with [llama.cpp](https://github.com/ggml-org/llama.cpp).

New code and examples use the [MIT license](LICENSE). Before redistributing or commercially reusing creator prompts, translations, images or videos, review [the attribution notes](NOTICE.md) and the terms of the original posts.
