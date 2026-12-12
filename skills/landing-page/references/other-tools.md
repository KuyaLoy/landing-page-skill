# This skill's own steps in other tools (Codex, Antigravity, T3 Code and others)

The steps are plain words; where one names a Claude tool, do this instead (with convert-to-wordpress's
`references/agents.md` > Per tool: Claude Code, Codex, Antigravity, T3 Code for the general part: install folders, loading the skill, the browser, the title):
- **Asking:** the tool's question tool; without one, numbered options with the recommended one first, then wait.
- **The fresh reader:** a subagent (Codex `spawn_agent`, Antigravity `invoke_subagent`), not a new chat.
- **Any other tool** (e.g. Muse Code): the fresh reader is a read-only subagent if it has one, else a new
  chat with the same brief; the QA rules stay in `references/qa.md`, the same in every tool.
- **Context:** Codex `/status`; no meter (Antigravity): checkpoint at every phase end.
- **Figma:** the Figma MCP server connected in this tool (figma-to-wordpress's `references/figma.md` > In other
  tools), else a blocker.
- **Browser steps** (live checks by eye, GTM preview): the tool's browser or the developer's own; live form tests
  in a browser no AI drives when the developer's rules say so.
- **Shell:** every script is Python or Node; on Windows `py -3` or `python` where a step says `python3`. In Git
  Bash a route like `/thankyou/` is fine (the scripts undo its path rewriting).
