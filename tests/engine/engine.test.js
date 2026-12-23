// The engine package as npm will have it (SReq 10.7, SD-27): `npm install`, then `npm run test:engine`. The archive
// is installed in an empty project, as an application installs it, and used there. npm takes N3, the engine's one
// dependency, from the registry, so these checks need the network.
//
// LA_ENGINE_ARCHIVE names the archive to check. release.yml sets it to the file that it stages on npm. Without it,
// the checks pack this revision's engine themselves.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { packEngine, MODULES } = require("../../scripts/pack-engine.js");

const ROOT = path.join(__dirname, "..", "..");
const NAME = "@linked.archi/metamodel-engine";
let tmp = null;
let archive = null;
let project = null;
let installed = null;

/** The environment without the settings `npm run` passes its scripts, so npm works on the folder it runs in. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_/i.test(k)));

/** Runs a program, and puts what it printed into the error when it fails. */
function run(command, args, options) {
  try {
    return execFileSync(command, args, { encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"], ...options });
  } catch (err) {
    throw new Error(`${path.basename(command)} ${args.join(" ")} failed:\n${err.stdout || ""}${err.stderr || err.message}`);
  }
}

/** The files under a folder, as sorted paths with forward slashes. */
function filesUnder(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
}

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "la-engine-"));
  archive = process.env.LA_ENGINE_ARCHIVE ? path.resolve(process.env.LA_ENGINE_ARCHIVE) : packEngine({ out: path.join(tmp, "dist") }).file;
  assert.ok(fs.existsSync(archive), `there is no archive ${archive}`);
  project = path.join(tmp, "project");
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project, "package.json"), JSON.stringify({ name: "uses-the-engine", version: "1.0.0", private: true }));
  const windows = process.platform === "win32";
  run(windows ? "npm.cmd" : "npm", ["install", archive, "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"], { cwd: project, shell: windows });
  installed = path.join(project, "node_modules", ...NAME.split("/"));
});
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

test("the package holds this revision's engine modules, its typed entry and the licence, and nothing else", () => {
  const modules = MODULES.map((name) => `js/${name}`);
  assert.deepEqual(filesUnder(installed), ["LICENSE", "NOTICE", "index.cjs", "index.d.cts", "package.json", ...modules].sort());
  for (const file of ["LICENSE", "NOTICE", ...modules]) {
    assert.ok(fs.readFileSync(path.join(installed, file)).equals(fs.readFileSync(path.join(ROOT, file))), `${file} differs from this revision's`);
  }
});

test("its manifest is ready for the public registry, at the version in the archive's name", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(installed, "package.json"), "utf8"));
  assert.equal(manifest.name, NAME);
  assert.equal(path.basename(archive), `linked.archi-metamodel-engine-${manifest.version}.tgz`);
  assert.equal(manifest.private, undefined);
  assert.deepEqual(manifest.publishConfig, { registry: "https://registry.npmjs.org/", access: "public" });
  // npm checks a version's provenance against the repository that its manifest names.
  assert.equal(manifest.repository.url, "git+https://github.com/linked-archi/metamodel-studio.git");
});

test("a TypeScript program compiles against the package and runs", () => {
  fs.copyFileSync(path.join(__dirname, "consumer.cts"), path.join(project, "consumer.cts"));
  run(process.execPath, [require.resolve("typescript/bin/tsc"), "--strict", "--target", "es2022", "--module", "nodenext",
    "--moduleResolution", "nodenext", "--outDir", "out", "consumer.cts"], { cwd: project });
  assert.match(run(process.execPath, [path.join("out", "consumer.cjs")], { cwd: project }), /round-tripped them unchanged/);
});

test("the kernel reads what the installed engine writes as it was designed", () => {
  const vitest = path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs");
  run(process.execPath, [vitest, "--run", "--config", "tests/kernel/vitest.config.mjs"],
    { cwd: ROOT, env: { ...ENV, LA_STUDIO_ENGINE: path.join(installed, "index.cjs") } });
});
