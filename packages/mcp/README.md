# Slopdeath MCP Server & Claude Desktop Extension (`.mcpb`)

Exposes the complete 2026 Six-Layer Anti-Slop, Fact-Lock, Voice Forge, and SlopTracker engine over the Model Context Protocol (`stdio`).

## Install in Claude Desktop (1-Click `.mcpb` Extension)

1. Run from the repo root:
   ```bash
   bun run mcp:pack
   ```
2. Open **Claude Desktop → Settings → Extensions → Advanced Settings → Install Extension...**
3. Select `packages/mcp/release/slopdeath.mcpb`.

## Or Configure Manually (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "slopdeath": {
      "command": "node",
      "args": ["C:/Projects/slopdeath/packages/mcp/dist/index.mjs"]
    }
  }
}
```
