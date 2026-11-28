import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const pkgRoot = resolve(import.meta.dir, "..");
const releaseDir = join(pkgRoot, "release");
const stageDir = join(releaseDir, "stage");
const outZip = join(releaseDir, "slopdeath-mcpb.zip");
const outMcpb = join(releaseDir, "slopdeath.mcpb");

if (!existsSync(join(pkgRoot, "dist", "index.mjs"))) {
  throw new Error("dist/index.mjs not found. Run `bun run build` first.");
}

rmSync(stageDir, { recursive: true, force: true });
rmSync(outZip, { force: true });
rmSync(outMcpb, { force: true });
mkdirSync(join(stageDir, "dist"), { recursive: true });

cpSync(join(pkgRoot, "manifest.json"), join(stageDir, "manifest.json"));
cpSync(join(pkgRoot, "dist", "index.mjs"), join(stageDir, "dist", "index.mjs"));
const readmePath = join(pkgRoot, "README.md");
if (existsSync(readmePath)) {
  cpSync(readmePath, join(stageDir, "README.md"));
}

if (process.platform === "win32") {
  execFileSync(
    "pwsh",
    [
      "-NoProfile",
      "-Command",
      `Compress-Archive -Path "${stageDir}\\*" -DestinationPath "${outZip}" -Force; Move-Item -Path "${outZip}" -Destination "${outMcpb}" -Force`,
    ],
    { stdio: "inherit" }
  );
} else {
  execFileSync("zip", ["-r", outMcpb, "."], {
    cwd: stageDir,
    stdio: "inherit",
  });
}

rmSync(stageDir, { recursive: true, force: true });
process.stdout.write(`Packed Claude Desktop MCPB bundle: ${outMcpb}\n`);
