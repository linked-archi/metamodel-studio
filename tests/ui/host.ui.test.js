// The page in a host's frame (SReq 14, SD-23): `npm run test:ui`, with Playwright and a browser, or it skips. The
// studio's page is served with a strict content security policy, as a host serves it, and framed by a page on the same
// origin that talks to it as host.d.ts says. The engine's side, round trips and terms, is checked by
// tests/studio.test.js.
"use strict";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("path");

let playwright = null;
try { playwright = require("playwright"); } catch (e) { /* not installed: every check skips */ }
const { core, generator, importer, templates } = require("../../index.js");

const ROOT = path.join(__dirname, "..", "..");
const ADDRESS = "https://platform.example.org/meta/example/architecture/";
// What a host serving the page might allow: its own scripts and styles only, no inline ones, and framing by itself.
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'";

let browser = null;
let served = null;
let why = playwright ? "" : "Playwright is not installed: npm install";

before(async () => {
  if (!playwright) return;
  for (const options of [{ channel: "chrome" }, {}]) {
    try { browser = await playwright.chromium.launch(Object.assign({ headless: true }, options)); break; } catch (e) { why = `No browser to run: ${e.message.split("\n")[0]}`; }
  }
  if (browser) served = await require("../../scripts/page.js").serve({ port: 0 });
});
after(async () => {
  if (browser) await browser.close();
  if (served) served.close();
});

const fixture = (name) => ({ name, text: fs.readFileSync(path.join(ROOT, "fixtures", "archimate4", name), "utf8") });
/** ArchiMate 4.0 as a host gives it: the manifest, the ontology and the taxonomy. */
const BASE = ["archimate4-metamodel.ttl", "archimate4-onto.ttl", "archimate4-tax.ttl"].map(fixture);

/**
 * A set the studio made, at the host's address: Cloud Platform, pinned to ArchiMate 4.0, as a revision to edit. As the
 * studio wrote it on its own, its parts are in the order they were made; as a host's page wrote it, in the order
 * import gives them (`imported`), which generating again keeps byte for byte.
 */
function revision(imported = true) {
  const p = core.normalize(JSON.parse(JSON.stringify(templates.cloudplatform.project)));
  p.meta.imports[0].base = core.baseIdentity(templates.archimate4.project);
  p.meta.baseIri = `${ADDRESS}operations/1.0/`;
  p.meta.slug = "operations";
  p.meta.version = "1.0.0";
  const made = generator.generate(p).filter((f) => /\.ttl$/.test(f.name)).map((f) => ({ name: f.name, text: f.content }));
  return imported ? importer.roundTrip(made).files.map((f) => ({ name: f.name, text: f.content })) : made;
}

/**
 * A host page on `origin` (the studio's own unless given), framing the studio's page served with `csp`; the page
 * records what the frame reports, its errors and its content security policy violations.
 */
async function hostPage(t, origin, csp = CSP) {
  if (!browser) { t.skip(why); return null; }
  const studio = `http://127.0.0.1:${served.address().port}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  t.after(() => context.close());
  const found = { errors: [], violations: [] };
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      (window.__violations = window.__violations || []).push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/__host__.html") {
      return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><html lang=\"en\"><title>Host</title><body></body></html>" });
    }
    const response = await route.fetch();
    const headers = Object.assign({}, response.headers());
    if (url.pathname === "/index.html") headers["content-security-policy"] = csp;
    return route.fulfill({ response, headers });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => found.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") found.errors.push(m.text()); });
  page.on("dialog", (d) => d.accept());
  await page.goto(`${origin || studio}/__host__.html`);
  return { page, found, studio };
}

/** Frames the studio and sends `open` once it has loaded, as the workspace does. */
async function openStudio(host, open) {
  await host.page.evaluate(async ([src, message]) => {
    const frame = document.createElement("iframe");
    frame.title = "Metamodel Studio";
    frame.width = "1400";
    frame.height = "900";
    frame.src = src;
    document.body.appendChild(frame);
    await new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
    const channel = new MessageChannel();
    window.__replies = [];
    window.__port = channel.port1;
    channel.port1.onmessage = (e) => window.__replies.push(e.data);
    frame.contentWindow.postMessage(message, "*", [channel.port2]);
  }, [`${host.studio}/index.html?host`, open]);
  return host.page.frameLocator("iframe");
}

/** The replies of the given type so far, waiting for at least `n` of them. */
async function replies(host, type, n = 1) {
  await host.page.waitForFunction(([t, k]) => (window.__replies || []).filter((r) => r.type === t).length >= k, [type, n], { timeout: 15000 });
  return host.page.evaluate((t) => window.__replies.filter((r) => r.type === t), type);
}
const last = async (host, type, n) => (await replies(host, type, n)).at(-1);
const collect = (host) => host.page.evaluate(() => window.__port.postMessage({ type: "collect" }));
const frame = (host) => host.page.frames().find((f) => f.url().includes("index.html?host"));
const kinds = (problems) => problems.map((p) => p.kind).sort();

async function clean(host) {
  const f = frame(host);
  assert.equal(await f.evaluate(() => localStorage.length), 0, "a host's page keeps nothing in the browser");
  assert.deepEqual(await f.evaluate(() => window.__violations || []), [], "no content security policy violation");
  assert.deepEqual(host.found.errors, []);
  // And the policy was in force: an inline script is refused.
  const ran = await f.evaluate(() => {
    const s = document.createElement("script");
    s.textContent = "window.__inline = true";
    document.head.appendChild(s);
    return window.__inline === true;
  });
  assert.equal(ran, false, "the frame runs under the policy");
}

test("a new extension opens pinned to the host's base, follows its slug into its address, and hands its Turtle back (SReq 14.1–14.4)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  const studio = await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE, theme: "dark" });
  const ready = await last(host, "ready");
  assert.equal(ready.baseIri, `${ADDRESS}extension/1.0/`);
  assert.equal(ready.revision, null);
  assert.equal(ready.changed, false);
  assert.deepEqual(ready.problems, []);
  // Nothing to open, keep or download: the host gives the project and takes its files.
  for (const id of ["btnNew", "btnOpen", "btnImport", "btnSave", "btnExport", "btnTheme"]) assert.equal(await studio.locator(`#${id}`).isVisible(), false, id);
  assert.equal(await studio.locator("html").getAttribute("data-theme"), "dark");
  assert.match(await studio.locator("#hostBar").innerText(), /New extension at https:\/\/platform\.example\.org\/meta\/example\/architecture\/extension\/1\.0\//);
  assert.match(await studio.locator(".base-status").first().innerText(), /ArchiMate 4\.0, given when the studio was opened/);

  // The slug is the extension's name in its address.
  const slug = studio.locator("label.field", { hasText: "File slug" }).locator("input");
  await slug.fill("Operations");
  const bad = await last(host, "state");
  // Checks say it too: a slug is lower case.
  assert.deepEqual(kinds(bad.problems), ["checks", "extension"]);
  assert.equal(bad.changed, true);
  await slug.fill("operations");
  await slug.press("Tab");
  await host.page.waitForFunction(() => window.__replies.at(-1).type === "state" && window.__replies.at(-1).problems.length === 0);
  assert.match(await studio.locator("label.field", { hasText: "Base IRI" }).innerText(), /architecture\/operations\/1\.0\//);

  // A type of its own.
  await studio.locator("#sidebar .nav-item", { hasText: "Elements" }).click();
  await studio.locator("button", { hasText: "+ Element" }).click();
  await collect(host);
  const files = (await last(host, "files")).files;
  assert.deepEqual(files.map((f) => f.name).sort(), ["metamodel", "notation", "onto", "shapes", "tax", "viewpoints"].map((d) => `operations-${d}.ttl`).sort());
  const onto = files.find((f) => f.name === "operations-onto.ttl").text;
  assert.match(onto, /<https:\/\/platform\.example\.org\/meta\/example\/architecture\/operations\/1\.0\/onto#>/);
  assert.match(onto, /owl:imports [^.]*<https:\/\/meta\.linked\.archi\/archimate4\/onto\/4\.0#>/);
  assert.match(onto, /ext:NewElement\n\ta owl:Class/);
  assert.match(files.find((f) => f.name === "operations-metamodel.ttl").text, /dct:requires/);
  await clean(host);
});

test("a revision opens when the studio keeps it whole, and asks for a new version once it changes (SReq 14.5, 14.6)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  const studio = await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE, revision: { number: 2, documents: revision() } });
  const ready = await last(host, "ready");
  assert.equal(ready.baseIri, `${ADDRESS}operations/1.0/`);
  assert.equal(ready.revision, 2);
  assert.equal(ready.version, "1.0.0");
  // As it was published, it is the same set: nothing to hand back yet.
  assert.deepEqual(kinds(ready.problems), ["unchanged"]);
  await collect(host);
  assert.deepEqual(kinds((await last(host, "blocked")).problems), ["unchanged"]);

  // A revision keeps its address, metamodel and language version: they are shown, not edited.
  assert.equal(await studio.locator("label.field", { hasText: "Base IRI" }).locator("input").count(), 0);
  assert.equal(await studio.locator("label.field", { hasText: "Language version" }).locator("input").count(), 0);
  await studio.locator("label.field", { hasText: "Title" }).locator("input").fill("Cloud Platform, revised");
  const changed = await last(host, "state");
  assert.equal(changed.changed, true);
  assert.deepEqual(kinds(changed.problems), ["version"]);
  assert.equal(changed.problems[0].next, "1.0.1");

  // The bar offers the next version; then the files can be taken.
  await studio.locator("#hostBar button", { hasText: "Use version 1.0.1" }).click();
  await host.page.waitForFunction(() => window.__replies.at(-1).type === "state" && window.__replies.at(-1).problems.length === 0);
  await collect(host);
  const files = (await last(host, "files")).files;
  assert.match(files.find((f) => f.name === "operations-onto.ttl").text, /owl:versionIRI <https:\/\/platform\.example\.org\/meta\/example\/architecture\/operations\/1\.0\/onto\/1\.0\.1#>/);

  // Deleting a type the revision defined is another language version, not a revision.
  await studio.locator("#sidebar .nav-item", { hasText: "Elements" }).click();
  await frame(host).evaluate(() => window.__studio.go("elements", "Workload"));
  await studio.locator("button.danger", { hasText: "Delete" }).click();
  const removed = await last(host, "state", 3);
  assert.ok(kinds(removed.problems).includes("terms"), JSON.stringify(removed.problems));
  assert.ok(removed.problems.find((p) => p.kind === "terms").terms.some((x) => x.iri === `${ADDRESS}operations/1.0/onto#Workload`));
  await clean(host);
});

test("a revision the studio wrote on its own needs a new version once, for the order generating it again gives (SReq 14.6)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE, revision: { number: 1, documents: revision(false) } });
  const ready = await last(host, "ready");
  assert.equal(ready.changed, false);
  assert.deepEqual(kinds(ready.problems), ["version"]);
  assert.match(ready.problems[0].message, /in another order than revision 1 has them/);
  await clean(host);
});

test("a revision an earlier release wrote opens, and takes the studio's own descriptions under a new version (SReq 14.5, 14.6)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  // Stored as release 0.3.1 wrote it, with that release's description of the shapes document (SD-26).
  const dir = path.join(ROOT, "tests", "fixtures", "written-by-0.3.1");
  const documents = fs.readdirSync(dir).sort().map((name) => ({ name, text: fs.readFileSync(path.join(dir, name), "utf8") }));
  const studio = await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE, revision: { number: 1, documents } });
  const ready = await last(host, "ready");
  assert.equal(ready.changed, false);
  assert.deepEqual(kinds(ready.problems), ["version"]);
  assert.match(ready.problems[0].message, /words its own descriptions of these documents differently from revision 1/);

  await studio.locator("#hostBar button", { hasText: "Use version 1.0.1" }).click();
  await host.page.waitForFunction(() => window.__replies.at(-1).type === "state" && window.__replies.at(-1).problems.length === 0);
  await collect(host);
  const shapes = (await last(host, "files")).files.find((f) => f.name === "operations-shapes.ttl").text;
  assert.doesNotMatch(shapes, /A relationship type with no rules is not constrained/);
  await clean(host);
});

test("a revision with statements the studio cannot hold is refused, with what it would drop (SReq 14.5)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  const documents = revision().map((d) => (d.name === "operations-onto.ttl"
    ? { name: d.name, text: `${d.text}\n<${ADDRESS}operations/1.0/onto#Workload> <https://example.org/unknown#note> "kept elsewhere" .\n` }
    : d));
  const studio = await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE, revision: { number: 1, documents } });
  const refused = await last(host, "refused");
  assert.equal(refused.problem.kind, "lossy");
  assert.equal(refused.problem.missing.count, 1);
  assert.match(refused.problem.missing.examples[0], /unknown#note/);
  await collect(host);
  assert.equal((await last(host, "blocked")).problems[0].kind, "lossy");
  assert.match(await studio.locator("main").innerText(), /The studio cannot open this/);
  await clean(host);
});

test("only the page's own origin opens it, and only from the window that frames it (SReq 14.1)", async (t) => {
  // A host on another origin, with a policy that lets it frame the page: the page's own check is what stops it.
  const other = browser ? `http://localhost:${served.address().port}` : "";
  const host = await hostPage(t, other, CSP.replace("frame-ancestors 'self'", "frame-ancestors *"));
  if (!host) return;
  // The studio ignores what it sends, and keeps waiting.
  const studio = await openStudio(host, { type: "metamodel-studio:open", protocol: 1, address: ADDRESS, base: BASE });
  await host.page.waitForTimeout(500);
  assert.deepEqual(await host.page.evaluate(() => window.__replies), []);
  assert.match(await studio.locator("main").innerText(), /Waiting for the page that opened the studio/);

  // Opened on its own, it says what the address is for.
  const own = await host.page.context().newPage();
  await own.goto(`${host.studio}/index.html?host`);
  assert.match(await own.locator("main").innerText(), /The studio for a page that frames it/);
  assert.equal(await own.evaluate(() => localStorage.length), 0);
});

test("a host speaking another protocol is told so (SReq 14.1)", async (t) => {
  const host = await hostPage(t);
  if (!host) return;
  await openStudio(host, { type: "metamodel-studio:open", protocol: 2, address: ADDRESS, base: BASE });
  assert.equal((await last(host, "refused")).problem.kind, "protocol");
  await clean(host);
});
