#!/usr/bin/env node
/*
 * The engine package, @linked.archi/metamodel-engine, packed for npm from the modules that the page and the
 * command line run (SReq 10.7, SD-27):
 *
 *   node scripts/pack-engine.js [--version <v>] [--out <dir>]
 *
 *   dist/linked.archi-metamodel-engine-<v>.tgz
 *
 * The engine is released with the studio and has the studio's version, so packages/engine/package.json names none.
 * As in scripts/build.js, a release gives its tag's version, and any other build is package.json's, the next
 * release's, with -dev.g<commit>. Needs TypeScript, a development dependency: npm install.
 */
"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { parseArgs } = require("node:util");
const { buildVersion } = require("./build.js");

const ROOT = path.resolve(__dirname, "..");
const ENGINE = path.join(ROOT, "packages", "engine");
/** The engine's modules under js/, which the package holds unchanged. */
const MODULES = ["core.js", "generator.js", "importer.js", "lint.js"];

/** Packs the engine into `out`, in place of an engine packed there before. Returns the archive's path and version. */
function packEngine({ version: given, out = path.join(ROOT, "dist") } = {}) {
  const version = buildVersion(given);
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), "la-metamodel-engine-"));
  try {
    fs.mkdirSync(out, { recursive: true });
    for (const name of fs.readdirSync(out)) {
      if (/^linked\.archi-metamodel-engine-.*\.tgz$/.test(name)) fs.rmSync(path.join(out, name));
    }
    const compiler = require.resolve("typescript/bin/tsc");
    execFileSync(process.execPath, [compiler, "-p", path.join(ENGINE, "tsconfig.json"), "--outDir", staging], { stdio: "inherit" });

    // The manifest in the repository is private, so that npm publish publishes nothing from a checkout. The one
    // packed is for the public registry, as the studio's is (SD-24).
    const { name, private: _private, ...rest } = JSON.parse(fs.readFileSync(path.join(ENGINE, "package.json"), "utf8"));
    const manifest = { name, version, ...rest, publishConfig: { registry: "https://registry.npmjs.org/", access: "public" } };
    fs.writeFileSync(path.join(staging, "package.json"), JSON.stringify(manifest, null, 2) + "\n");

    for (const file of ["LICENSE", "NOTICE"]) fs.copyFileSync(path.join(ROOT, file), path.join(staging, file));
    fs.mkdirSync(path.join(staging, "js"));
    for (const file of MODULES) fs.copyFileSync(path.join(ROOT, "js", file), path.join(staging, "js", file));

    const windows = process.platform === "win32";
    execFileSync(windows ? "npm.cmd" : "npm", ["pack", staging, "--ignore-scripts", "--pack-destination", path.resolve(out), "--loglevel=error"],
      { cwd: ROOT, shell: windows, stdio: ["ignore", "ignore", "inherit"] });
    return { version, file: path.join(out, `linked.archi-metamodel-engine-${version}.tgz`) };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

if (require.main === module) {
  try {
    const { values } = parseArgs({ options: { version: { type: "string" }, out: { type: "string" } } });
    const packed = packEngine(values);
    console.log(`Metamodel engine ${packed.version}`);
    console.log(`  ${path.relative(process.cwd(), packed.file)}`);
  } catch (err) {
    console.error(`error: ${err.message}`);
    process.exitCode = 1;
  }
}

module.exports = { packEngine, MODULES };
