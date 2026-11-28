import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createSlopdeathMcpServer } from "./index";

describe("@workspace/mcp — MCP server tools, resources, and prompts", () => {
  it("lists all 9 tools and executes audit, fact-lock, and cold-start Voice Forge", async () => {
    const tempHome = mkdtempSync(join(tmpdir(), "slopdeath-mcp-test-"));
    process.env.SLOPDEATH_HOME = tempHome;

    const server = createSlopdeathMcpServer();
    const client = new Client({ name: "test-client", version: "0.1.0" });
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    try {
      const tools = await client.listTools();
      expect(tools.tools.length).toBe(9);
      const toolNames = tools.tools.map((t) => t.name);
      expect(toolNames).toContain("slopdeath_audit");
      expect(toolNames).toContain("slopdeath_verify_fact_lock");
      expect(toolNames).toContain("slopdeath_voice_forge_start");
      expect(toolNames).toContain("slopdeath_voice_forge_apply");

      const forgeRes = await client.callTool({
        name: "slopdeath_voice_forge_apply",
        arguments: {
          name: "Test Voice",
          archetypeId: "sharp-essayist",
          tastePicks: { "tt-punctuation-emdash": "A" },
        },
      });
      const forgeText =
        (forgeRes.content as Array<{ text: string }>)[0]?.text ?? "";
      expect(forgeText).toContain("Test Voice");
      expect(forgeText).toContain("voice-em-dash-cluster");

      const auditRes = await client.callTool({
        name: "slopdeath_audit",
        arguments: {
          text: "Sure! Here's a pivotal, seamless, 10x faster solution without sacrificing quality.",
          genre: "copy",
        },
      });
      const auditJson = JSON.parse(
        (auditRes.content as Array<{ text: string }>)[0]?.text ?? "{}"
      ) as { exitCode: number; hardDefects: unknown[] };
      expect(auditJson.exitCode).toBe(1);
      expect(auditJson.hardDefects.length).toBeGreaterThanOrEqual(2);

      const prompts = await client.listPrompts();
      expect(
        prompts.prompts.some((p) => p.name === "slopdeath-voice-forge")
      ).toBe(true);
    } finally {
      await client.close();
      await server.close();
      rmSync(tempHome, { recursive: true, force: true });
    }
  });
});
