# @causivo/brain-mcp

[![Causivo Brain MCP server](https://glama.ai/mcp/servers/waynefu001/causivo-brain-mcp/badge)](https://glama.ai/mcp/servers/waynefu001/causivo-brain-mcp) [![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-waynefu001-causivo-brain-mcp-fb4c4d08/badge.svg)](https://www.tensorblock.co/mcp/servers/github-waynefu001-causivo-brain-mcp-fb4c4d08)

**One shared brain for Claude Code, Codex CLI, Cursor, Windsurf, and Gemini CLI.**

Stop re-explaining your repository, deployment state, and production guardrails every time you open a new coding agent session.

Causivo Brain provides a physically isolated, per-tenant SQLite + FTS5 memory plane over native **Streamable HTTP MCP** (`https://www.causivo.ai/api/brain/mcp`) plus this zero-dependency Node.js CLI / stdio bridge.

## Glama MCP Listing

Explore Causivo Brain on [Glama MCP Directory](https://glama.ai/mcp/servers/waynefu001/causivo-brain-mcp):

- Browse all 7 tool definitions and inspect our quality score
- Test the MCP server online using [Glama MCP Inspector](https://glama.ai/mcp/inspector)

## 30-Second Quickstart

### 1. Generate a Free API Key (No credit card)

Either visit [https://www.causivo.ai/brain/](https://www.causivo.ai/brain/) or run directly from your terminal:

```bash
npx -y github:waynefu001/causivo-brain-mcp signup you@company.com
```

### 2. Connect Your Agents

**Claude Code (native Streamable HTTP — zero local daemon needed):**

```bash
claude mcp add --transport http causivo-brain https://www.causivo.ai/api/brain/mcp \
  --header "Authorization: Bearer cb_live_YOUR_API_KEY"
```

**Cursor / Windsurf (`.cursor/mcp.json`):**

```json
{
  "mcpServers": {
    "causivo-brain": {
      "url": "https://www.causivo.ai/api/brain/mcp",
      "headers": {
        "Authorization": "Bearer cb_live_YOUR_API_KEY"
      }
    }
  }
}
```

**Codex CLI / Any Stdio MCP Host:**

```bash
export CAUSIVO_BRAIN_API_KEY="cb_live_YOUR_API_KEY"
npx -y github:waynefu001/causivo-brain-mcp
```

## Included MCP Tools (7)

| Tool | Purpose |
| --- | --- |
| `brain_digest` | Session startup snapshot: open tasks, active facts, guardrails, recent events |
| `brain_upsert_fact` | Write or overwrite canonical current truth by stable `key` |
| `brain_checkpoint_task` | Save structured task progress + concrete `next_step` for handoff across agents |
| `brain_preflight` | Check risky actions against guardrails (`allow \| warn \| approval_required \| hard_deny`) |
| `brain_add_constraint` | Persist durable safety guardrails so no agent repeats past production mistakes |
| `brain_search` | Fast BM25 full-text search across all facts, tasks, constraints, and events |
| `brain_write_event` | Append actor-attributed audit logs (`claude`, `codex`, `cursor`, `gemini`) |

## License

MIT © Causivo, LLC
