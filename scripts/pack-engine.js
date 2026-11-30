// Pack the A2 engine from the same sources the Studio page and CLI run.
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { parseArgs } = require("node:util");

const root = path.resolve(__dirname, "..");
const engine = path.join(root, "packages", "engine");
const { values, positionals } = parseArgs({
  allowPositionals: true, options: { "public-npm": { type: "boolean" } },
});
if (positionals.length > 1) throw new Error("Give one output directory.");
const publicNpm = values["public-npm"];
const output = path.resolve(positionals[0] ?? path.join(root, "dist", publicNpm ? "public-npm" : ""));
const staging = fs.mkdtempSync(path.join(os.tmpdir(), "la-metamodel-engine-"));
try {
  fs.mkdirSync(output, { recursive: true });
  const compiler = require.resolve("typescript/bin/tsc");
  execFileSync(process.execPath, [compiler, "-p", path.join(engine, "tsconfig.json"), "--outDir", staging], { stdio: "inherit" });
  const manifestFile = path.join(engine, "package.json");
  const packedManifest = path.join(staging, "package.json");
  if (publicNpm) {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    delete manifest.private;
    manifest.publishConfig = { registry: "https://registry.npmjs.org/", access: "public" };
    fs.writeFileSync(packedManifest, JSON.stringify(manifest, null, 2) + "\n");
  } else {
    fs.copyFileSync(manifestFile, packedManifest);
  }
  for (const file of ["LICENSE", "NOTICE"]) fs.copyFileSync(path.join(root, file), path.join(staging, file));
  fs.mkdirSync(path.join(staging, "js"));
  for (const file of ["core.js", "generator.js", "importer.js", "lint.js"]) {
    fs.copyFileSync(path.join(root, "js", file), path.join(staging, "js", file));
  }
  const windows = process.platform === "win32";
  execFileSync(windows ? "npm.cmd" : "npm", ["pack", staging, "--ignore-scripts", "--pack-destination", output], {
    cwd: root, shell: windows, stdio: "inherit",
  });
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
