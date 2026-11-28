import { describe, expect, it } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runCli } from "./index";

describe("@workspace/cli — CLI command execution", () => {
  it("audits, verifies Fact-Lock, and forges Voice DNA cleanly", async () => {
    const tempDir = mkdtempSync(join(tmpdir(), "slopdeath-cli-test-"));
    process.env.SLOPDEATH_HOME = tempDir;

    try {
      const sloppyPath = join(tempDir, "sloppy.md");
      const cleanPath = join(tempDir, "clean.md");
      writeFileSync(
        sloppyPath,
        "Sure! Here's your draft: In this guide, we will explore 10x faster workflows [TODO].",
        "utf8"
      );
      writeFileSync(
        cleanPath,
        "On May 4, 2026 we cut query time from 18s to 1.8s on 10M rows. That suggests the covering index worked, even if cold caches still spike occasionally.",
        "utf8"
      );

      expect(await runCli(["audit", sloppyPath, "--genre", "articles"])).toBe(
        1
      );
      expect(await runCli(["audit", cleanPath, "--genre", "articles"])).toBe(0);
      expect(
        await runCli(["verify", "--orig", cleanPath, "--revised", cleanPath])
      ).toBe(0);
      expect(
        await runCli([
          "forge",
          "--archetype",
          "field-engineer",
          "--name",
          "CLI Voice",
          "--pick",
          "tt-opening-direction=A,tt-punctuation-emdash=A",
        ])
      ).toBe(0);
      expect(await runCli(["genres"])).toBe(0);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
