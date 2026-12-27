# Muse prompt library

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated. A local browser application and a Node.js stdio MCP server share the search and interview code. Python is used only to rebuild the corpus. The generation workflow is available in Codex and Claude Code.

## Users

People exploring Muse video examples in Korean or English, and creators who want to refine a video or image request before committing to generation.

## Product purpose

Find a scene, check what the prompt asked for, watch a linked example where available, and use the prompt or make it one's own. Capture the few visual choices the author has not made yet, with a short record of alternatives.

## Constraints

- Keep videos easy to browse. Include image prompts without suggesting they have a timeline.
- Preserve attribution, original posts, and the variations behind merged results.
- Keep creator text and translations in a local layer. Show which media a remote site serves.
- Respect the user's original words. Never turn an unselected suggestion into an instruction.
- Use a common interview in the browser, the plugins, and MCP. The person using the tool chooses whether to generate with an external provider.

## Evidence

The two input snapshots and their checksums are in [data/sources.json](data/sources.json). The source data includes a mix of clips, stills, missing media, partial scripts, and multi-shot prompts.
