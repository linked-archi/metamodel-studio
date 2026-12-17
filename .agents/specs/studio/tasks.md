# Tasks: Metamodel Studio

`(SReq n.m)` points at `requirements.md`, `(SD-n)` at `design.md`.

---

## Rules within those above — 2026-12-17 (SReq 8.1, 12.8, SD-25)

A relationship type's rules are compared with those of the nearest type above it that has rules, in the project or
in a base the studio carries, with subtypes counted. Decision confirmed on 2026-12-17. The work is in
`.agents/tasks/agent-round-trip/`.

- [x] `lint.js`: `rulesAbove` reads the project's types and rules, and each base's, as IRIs, and finds the nearest
  type above a relationship type that has rules; a warning says how many of its pairs are outside them, names one,
  and says whose rules they are and when their shape applies (SD-25)
- [x] Tests (`studio.test.js`), both failing on the code before: in the project, a subtype's pair its parent's shape
  takes is not warned of, one outside is, and a parent with no rules passes on its own parent's (SReq 8.1); under
  `am4:Composition`, through a type of the project with no rules, under `am4:ReadAccess` and `am4:Serving`, with
  junctions, and with a type of a language the studio does not have; nothing without the base (SReq 12.8)
- [x] SReq 8.1 and 12.8, SD-18 and SD-25, the README's *Checks*, and *Known limitations* below
- [x] A review on 2026-12-17, each finding tried by a second agent, confirmed and fixed: core's types and the
  languages a base extends in turn were unknown, and so was a misspelt type of ArchiMate 4.0, so their pairs went
  uncounted; a string where a list belongs stopped the checks; the README did not say that a host's page compares
  nothing; *Not constrained by any rule* named types held to the rules above them, as SReq 3.4 and the shapes
  document's description said (both reworded); nothing tested an outside type with parents. A further test fails
  without each of these fixes, the six undone one at a time. Refuted: an abstract end (its own instances fail the
  parent's shape), the nearest type with rules compared alone (SD-25 now says why), and a project whose shapes
  are switched off. The generator's shapes over direct predicates, found by the
  same review, are under *Known limitations*
- [x] Checked after the review's fixes: `npm test` (58), the Python tests (13), `npm run test:kernel` (33), the
  page's checks (25); the templates lint as before, but for ArchiMate 4.0's *Not constrained by any rule*, which no
  longer names Composition, DirectedAssociation and the three accesses, held to their parents' rules; an extension
  of ArchiMate 4.0 with pairs reversed under `am4:Composition` and `am4:Access` gets one warning for each, through
  `la-studio lint`

## Release 0.3.1 — 2026-12-16

The first release through `release.yml`'s job `npm` (*npm from the release workflow*, below), with no other change
since 0.3.0. Decision confirmed on 2026-12-16: `0.3.1`.

- [x] The README's install lines name `0.3.1`; `package.json`'s `version` is `0.3.1` already (SD-19, SD-24)
- [x] On the release's source: `npm ci`, `npm test` (55), the Python tests (13), `npm run test:kernel` (33), the
  build and the page's checks (25)
- [x] The tag `v0.3.1` (`61336b9`): `release.yml` made the GitHub release *Metamodel Studio 0.3.1* with both
  packages, then deployed the demo; CI passed on the same commit. The job `npm` waits in the environment `npm`
- [x] Checked: the release's two files have GitHub's digests (`f83f8cf3…`, `24a143d0…`), and the npm package the
  SHA-256 and integrity of the run's summary (`sha512-o++zhXK5…`); the demo's copies are the same bytes, and their
  contents equal a local build from the tag. Installed from the release's address, the package says
  `la-studio 0.3.1`, generates a set and brings it back exactly; a host's TypeScript compiles against the installed
  contract; Studio's kernel checks (33) pass on the installed package's engine. The live page, its `?host` address
  and `packages/` load with no error logged or request failed
- [x] `package.json`'s `version` set to the one after, `0.3.2`
- [x] The trusted publisher on npm (*npm from the release workflow*, below), then the run's approval in the
  environment `npm`, then npm's approval of the staged version: `0.3.1` on npm on 2026-12-16, under `latest`
- [x] Checked: npm's `dist.integrity` is the run's summary's, and its file the release's byte for byte. Its
  provenance names this repository, `release.yml`, the tag `v0.3.1`, its commit and the run; `npm audit
  signatures` verifies the registry's signature and the attestation. Installed by name in a clean project, it says
  `la-studio 0.3.1`, generates a set and brings it back exactly, a host's TypeScript compiles against its contract,
  and Studio's kernel checks (33) pass on its engine

## npm from the release workflow — 2026-12-16 (SReq 10.5, 10.6, SD-24)

`@linked.archi/metamodel-studio` published to npm by `release.yml`, as the kernel is by its workflow. Decision
confirmed on 2026-12-16.

- [x] `release.yml`: the job `release` writes the npm package's SHA-256 and integrity to the run's summary and keeps
  the file as the artifact `npm-package`; the job `npm`, after it, in the environment `npm`, stages that file with
  `npm stage publish --access public --provenance`, under the dist-tag `latest`, or `next` for a version with a
  label, with npm 11 and the run's OIDC token (SD-24)
- [x] The README (*Installing*, *The studio's package on npm*, *Releases and the demo*), SReq 10.5 and 10.6, SD-19,
  SD-24, the open questions and the conventions
- [x] Once, on GitHub (2026-12-16): the environment `npm`, with a required reviewer and the tag pattern `v*` only
  (*Prevent self-review* cleared); the ruleset `release tags`, active on the tags `v*`, which organization and
  repository admins and maintainers may create, move or delete
- [x] Once, on npm (2026-12-16), just before the run's approval: the trusted publisher, GitHub Actions,
  `linked-archi`, `metamodel-studio`, `release.yml`, `npm`. npm records that `0.3.1` came through it and which
  maintainer approved it
- [ ] Confirmed by a maintainer, with two-factor authentication: the trusted publisher allows staging only
  (`npm trust list @linked.archi/metamodel-studio`, or the package's *Settings › Trusted publishing*)
- [x] The first release through it: *Release 0.3.1*, above

## Release 0.3.0 — 2026-12-15

The studio in a host's page (SReq 14, SD-23), and the package's new name, `@linked.archi/metamodel-studio`
(SD-24). Decision confirmed on 2026-12-15: `0.3.0`.

- [x] `package.json`'s `version` `0.3.0`, the release's; the README's install address names `v0.3.0` and the
  package's new file name, `linked.archi-metamodel-studio-0.3.0.tgz` (SD-19, SD-24)
- [x] On the release's source: `npm ci`, `npm test` (55), the Python tests (13), `npm run test:kernel` (33), the
  build and the page's checks (25)
- [x] The tag `v0.3.0` (`2fc358a`): `release.yml` made the GitHub release *Metamodel Studio 0.3.0* with both
  packages, then deployed the demo; CI passed on the same commit
- [x] Checked: the release's two files have GitHub's digests (`e3741488…`, `19e262c9…`), the demo's copies are the
  same bytes, and their contents equal a local build from the tag. Installed from the release's address, the
  package says `la-studio 0.3.0`, generates a set and brings it back exactly; a host's TypeScript compiles against
  the installed contract; Studio's kernel checks (33) pass on the installed package's engine. The live page, its
  `?host` address and `packages/` load with no error logged or request failed
- [x] `package.json`'s `version` set to the one after, `0.3.1`
- [x] `@linked.archi/metamodel-studio` 0.3.0 on npm (2026-12-16, `sha512-Zyp+y04Q…`), staged by hand from the
  release's file and approved (SD-24); npm made its placeholder, `0.0.0-stage`, with it. The registry's copy is
  the release's file byte for byte; installed by name in a clean project, its lockfile names that integrity, it
  says `la-studio 0.3.0`, and Studio's kernel checks (33) pass on its engine
- [ ] Ninth in the platform's release order (`docs/npm-releases.md` in the platform)

## In a host's page — 2026-12-15 (SReq 14, SD-23, SD-24)

The studio framed by the workspace's Administration → Metamodel sets, to make extensions of the languages it serves
and their next revisions (platform decision PD-21). Decision confirmed on 2026-12-15: Studio's own page, framed;
extensions only; the package `@linked.archi/metamodel-studio`. The work is in `.agents/tasks/host-mode/`.

- [x] Engine: `importer.compareDocuments` and `importer.roundTrip`, the strict comparison (SD-23). The three
  starting points come back exactly (blank 5 ms, Cloud Platform 15 ms, ArchiMate 4.0 402 ms), and so does Cloud
  Platform pinned to ArchiMate 4.0; the published ArchiMate 4.0 does not (28,691 statements dropped and 21,242
  added, 552 ms), and a swapped list is found
- [x] Engine: `importer.setTerms`, a set's terms by kind, as the platform reads them; the three calls typed in
  `packages/engine/index.cts`
- [x] Fixed, each with a test that fails without the fix: the file slug of a set at a platform address, now read
  from the ontology's file name; a set that leaves documents out, now read from its own manifest
- [x] The page's host mode, `index.html?host` (SReq 14.1–14.6), and the contract, `host.d.ts` (SReq 14.7)
- [x] The package `@linked.archi/metamodel-studio`: packed as `linked.archi-metamodel-studio-<version>.tgz`, without
  `private` and with a `publishConfig` for public npm; `release.yml` attaches it by that name (SD-24)
- [x] `npm test` (55; a host's TypeScript compiles against the contract from the installed package), the Python
  tests (13), `npm run test:kernel` (33), the page's checks (`npm run test:ui`, 25; the 6 in a host's page run
  under a strict content security policy, proved in force), and the engine's `tsc`. `npm run templates` leaves
  `templates/templates.js` byte for byte as it was
- [x] The names, confirmed on 2026-12-15: `?host`, `metamodel-studio:open`, the messages `ready`, `refused`,
  `state`, `collect`, `files` and `blocked`, the types and problem kinds in `host.d.ts`, and `compareDocuments`,
  `roundTrip` and `setTerms`
- [x] The first release under the new name is `0.3.0` (decision confirmed on 2026-12-15): `package.json`'s
  `version`, and the lockfile's, which also takes the new name. `npm test` (55) passes on it
- [x] Released in `0.3.0`, and on npm since 2026-12-16: *Release 0.3.0*, above
- [ ] The engine on npm, 0.1.0, has none of the three new calls until its next release

## Release 0.2.0 — 2026-12-06

The first release since `v0.1.0` (2026-11-25): the kernel from npm, now `0.1.8`, extensions A2–A4, a form's field
from another vocabulary, and the Phase C engine and browser authoring. Decision confirmed on 2026-12-06: `0.2.0`.

- [x] `package.json`'s `version` `0.2.0`, the release's (it still named `0.1.0`); the README's install address
  names `v0.2.0` (SD-19)
- [x] On the release's source: `npm ci`, `npm test` (49), the Python tests (13), `npm run test:kernel` (33), the
  build and the page's checks (19); CI on `Kernel 0.1.8`
- [x] The tag `v0.2.0` (`43dada4`): `release.yml` made the GitHub release *Metamodel Studio 0.2.0* with both
  packages, then deployed the demo; CI passed on the same commit
- [x] Checked: the demo's copies of the release's two files are the same bytes, an install from the release's
  address says `la-studio 0.2.0`, and the live page loads with no error logged or request failed
- [x] `package.json`'s `version` set to the one after, `0.2.1`
- [x] The engine's manifest names its repository, public like the studio. Packed with `--public-npm` from the
  release's source (SHA-256 `c318b420…`), it passes Studio's kernel checks (33) installed from the archive
- [x] `@linked.archi/metamodel-engine` 0.1.0 on npm (2026-12-06, `sha512-mvTm4x4D…`), eighth in the platform's
  release order (`npm-releases.md`): the registry's copy is the archive packed from `v0.2.0` byte for byte, and
  Studio's kernel checks (33) pass on it installed by name in a clean project; the README installs it from npm

## Kernel 0.1.8 — 2026-12-05

The kernel release with a view read in IRI order, an uploaded file found by the document its name is in, and
palettes from one copy of the metamodels. Studio's next work comes after the workspace's (decision confirmed on
2026-12-05).

- [x] `@linked.archi/kernel` 0.1.8 from npm, its exact version in `package.json` and the lockfile
  (`sha512-0rNwdCEX…`) (SReq 9.5, SD-7)
- [x] Fixtures: `npm run fixtures` finds them matching its assets, which `0.1.8` did not change (SD-6)
- [x] `npm test` (49), the Python tests (13), `npm run test:kernel` (33), the page's checks (`npm run test:ui`, 19)
  and the build pass

## Kernel 0.1.7 — 2026-12-04

Studio uses the kernel release with the shared styles and core-vis 0.11.

- [x] `@linked.archi/kernel` 0.1.7 from npm, its exact version in `package.json` and the lockfile
  (`sha512-Ar71ol/A…`) (SReq 9.5, SD-7)
- [x] Fixtures refreshed from it: the core ontology (its note on `arch:crossLanguageMappings`), core-vis 0.11 and
  ArchiMate 4.0's manifest with its cross-language mappings; the templates rebuilt, unchanged (SD-6)
- [x] `npm ci`, `npm test` (49), the Python tests (13), `npm run test:kernel` (33), the build and the page's
  checks (19) pass

## Kernel 0.1.6 — 2026-12-03

Studio uses the npm release of the kernel with Oxigraph 0.5.13.

- [x] `@linked.archi/kernel` 0.1.6 from npm, its exact version in `package.json` and the lockfile. It was 0.1.5
  from the archive in `tests/kernel/`, which is removed (SReq 9.5, SD-7)
- [x] The lockfile names the published 0.1.6 (`sha512-ilL/cby8…`). The build installed before it was published
  (`sha512-Ngge8uKF…`) differs from it, and `npm ci` from an empty cache stopped at its integrity
- [x] CI's last step installs it with `npm ci`, as it installed the archive, and runs the kernel checks. Rehearsed
  from a clean copy of what Git holds, with an empty npm cache
- [x] The kernel checks, `npm run fixtures` and the page's check of a base not bundled read it by its new name
- [x] Fixtures refreshed from it: core 0.8.0, core-vis 0.10, and ArchiMate 4.0's ontology, taxonomy and manifest;
  the templates rebuilt (SD-6). ArchiMate 4.0 has ten proposal orders, `ActiveStructureServiceProposalOrder` the
  new one; import keeps all ten, with their members and what they apply to — *studio.test.js,
  test_metamodel_studio.py, consumers.test.mjs*. The published core ontology spells *realization* and *realized*,
  as linked-archi-meta does; the templates are unchanged by it
- [x] `npm test` (49), the Python tests (13), `npm run test:kernel` (32) and the page's checks (19) pass
- [x] Kernel 0.1.6 published (the kernel's `RELEASING.md`), on npm since 2026-12-03

### Rebase verification — 2026-12-04

- [x] `npm ci` installed the exact npm kernel version. `npm run fixtures -- --check` matched all nine fixtures.
- [x] Node tests (49), Python tests (13), kernel tests (33) and Chrome browser tests (19) passed. The CLI generated and
  linted the Cloud Platform template. The standalone package, demo site and shared engine built.
- [x] The public engine archive matched the reviewed SHA-256
  `328a554f70590a8cbb7f8d089346122def2278b322a5b57e4f7e132993bf3540`. All 33 kernel checks passed with the
  engine installed from that archive in a clean consumer.
- The workspace's vendored kernel `0.1.6` differs from the npm package in seven Turtle assets.

## The kernel from the public npm registry — 2026-12-01 (SReq 9.5, SD-7)

The published kernel `0.1.5` matched the archive previously kept in `tests/kernel/` (SHA-256 `a2b0665e…`).
Studio moved to the exact npm version. To update the development dependency, run
`npm install --save-dev --save-exact @linked.archi/kernel@<version>`, then `npm run fixtures` and `npm run templates`.

- [x] At the time, `package.json` pinned `"@linked.archi/kernel": "0.1.5"` and the lockfile recorded its published
  integrity from `registry.npmjs.org`
- [x] `npm ci` installs it from the registry, with no token: the package is public. `npm audit` finds nothing
- [x] `tests/kernel/kernel-pin.test.mjs` keeps the pin: an exact version, resolved from the registry
- [x] README, requirement 9.5, SD-7 (its open question gone), the CI step's note, the conventions; the known
  limitation *The kernel is not published yet* is gone

## Kernel 0.1.5 release candidate — 2026-12-01 (SReq 9.5, SD-7)

- [x] Update the test archive and lockfile to kernel `ae584d7`, SHA-256
  `a2b0665e307687426cd2aa19a88562321ddb659e0383b2bcdef48c885fc93314`.
  The workspace and la-gram use the same archive.
- [x] Fixtures match. The site builds and 49 Node, 13 Python, 32 kernel and 19 browser tests pass.
  The same 32 kernel tests pass with the public engine archive in a clean consumer.
- [x] The browser Studio extension is used in the workspace and la-gram interoperability suite
  with the same kernel and engine archive.

## The kernel's 0.1.5, with folder entries — 2026-12-01 (SReq 9.5, SD-7)

la-gram installs the kernel's `0.1.5` repacked on 2026-12-01: a folder's list entries named as the converters name
them (`folderEntryIri`, the kernel's KReq 4.15, KD-26), for la-gram's import of an exchange file's folders. Nothing the
studio generates or reads changes. The studio follows it onto the same bytes.

- [x] The archive in `tests/kernel/`, SHA-256 `1f36746c…`, as the kernel's `tasks.md` records; it replaces
  `efdcd00e…`. `npm install ./tests/kernel/linked.archi-kernel-0.1.5.tgz` changed only the lockfile's integrity
- [x] `npm run fixtures -- --check`: the fixtures match the kernel's assets, so the templates are unchanged
- [x] `npm test` (49) and `npm run test:kernel` (32) pass

## The kernel's 0.1.5, repacked again — 2026-11-30 (SReq 9.5, SD-7)

la-gram installs the kernel's `0.1.5` repacked on 2026-11-30: validation after an edit validates what the edit can
change, not the whole model for an edit's stamps (the kernel's KD-21); property suggestions read the model by pattern
(KD-22); unloading a metamodel no longer reads the model back (KD-23); ArchiMate 3.2's
`BusinessProcessOwnershipShape` reordered, the same findings; a model's graphs hold what the converters put in them,
its folders in the model graph (KD-24); a large batch of quads loads at once (KD-25). The studio follows it onto the
same bytes.

- [x] The archive in `tests/kernel/`, SHA-256 `efdcd00e…`, as the kernel's `tasks.md` records; it replaces
  `67b7f31e…` (and `23db6fe2…` and `f1a2e60f…`, installed earlier the same day). `npm install ./tests/kernel/linked.archi-kernel-0.1.5.tgz`
  changed only the lockfile's integrity
- [x] `npm run fixtures -- --check`: the fixtures match the kernel's assets, so the templates are unchanged
- [x] `npm test` (49) and `npm run test:kernel` (32) pass

## Phase C release scope, 2026-11-29

- [x] Pack `@linked.archi/metamodel-engine@0.1.0` and install the shared `@linked.archi/kernel@0.1.5`.
  The public engine archive passes all 32 kernel checks in a separate install. Studio's site build,
  49 Node tests, 13 Python tests and 19 browser checks pass.
- [ ] Qualify the registry install after publication.

## Phase C engine and browser authoring, 2026-11-29

- [x] A2 local `@linked-archi/metamodel-engine@0.1.0` package built twice with identical bytes. A clean
  consumer typechecks and generates and reimports in Chromium. The 32 kernel checks pass on the archive.
- [x] A3 Overview pins a verified version. The browser follows a pasted base manifest URL and rejects
  a different ontology version. The importer restores an extension made only of subtypes of external classes.
- [x] A4 Forms writes standard SHACL groups, field names, order and constraints. Studio and the packed
  engine generate the same bytes. The workspace applies the authored field and la-gram edits it back.
- [x] Studio build, 49 Node tests, 13 Python tests and 19 Studio browser checks pass. See the
  [archive digest and two-tool checks](../../tasks/phase-c-engine/tasks.md).
- [x] Prepare the engine archive for the owner's public npm target. The release dry run and 32 kernel
  checks pass on that archive.
- [ ] Qualify the published package. Hosted W08/F05 follows the server work.

## A form's field from another vocabulary, as la-gram offers it — 2026-11-28

- [x] *consumers.test.mjs*: a Cloud Platform form for Microservice with a field `https://schema.org/about`, minimum
  count 1. The kernel's property catalog, la-gram's, offers it for a microservice under *For Microservice*,
  required, and not for a database (SReq 9.6, 13.2).
- [x] `npm run test:kernel` (32), `npm test` (48) and the Python tests (13) pass.

## A4 Form authoring scope — 2026-11-25

- [x] Align the plan with the current S01 contract. Author SHACL sections, field names and order, and
  language-tagged ontology and taxonomy labels for any metamodel.
- [x] Generate and reimport Studio-authored groups, ordered fields, localized names, nested node shapes and
  references in the project JSON. Preserve ontology and taxonomy labels with their language tags.
- [ ] Provide browser controls for authoring form groups, fields and localized labels. Support importing
  published custom forms beyond the Studio-generated shape and group IRIs.

## A1 Align with core, core-vis and the kernel

**2026-11-21: done, uncommitted, for review.** Working notes and the failing baseline: `../../tasks/a1-align/`.

- [x] Checked in la-gram's page (its web build of 2026-11-21, headless Chrome): the Cloud Platform set uploaded file by file, the manifest last; *Show loaded assets…* lists every document loaded and nothing incomplete; the palette has Compute, Data and Integration; the canvas draws the database as a cylinder, usage and publication dashed, deployment with a dot at its start and a filled arrowhead, exposure in its colour; drawing a line proposes the studio's relationship first, and from a database to a microservice offers no usage. Validation reports the required resilience level on the two workloads, as the attribute shape says (2026-11-21)

- [x] Working documents: `.agents/` (conventions, requirements, design, plan, tasks), `.kiro` links, `AGENTS.md`, `CLAUDE.md`; the draft platform decision (2026-11-21)
- [x] Kernel checks written first, failing on the code as it was: 7 failed, 8 passed, 5 skipped (SReq 9, SD-7) — *tests/kernel/consumers.test.mjs*, *baseline.md*
- [x] Notation in core-vis terms: shape types on the style, line styles, both line ends, colours on the style (SReq 6.2–6.4, SD-2) — *studio.test.js*, *consumers.test.mjs*
- [x] Own shapes: cylinder and folder built in, project shapes, import keeps a notation's own shapes (SReq 6.5, SD-3) — *studio.test.js*
- [x] The notation document imports core-vis (SReq 6.1) — *studio.test.js*
- [x] Proposal orders: `skos:OrderedCollection`s named by `arch:relationshipProposalOrder`, general and scoped, generated, imported and edited (SReq 4.2–4.3, 1.4, SD-4) — *studio.test.js*, *consumers.test.mjs*, *test_metamodel_studio.py*
- [x] The taxonomy as a plain `skos:ConceptScheme` (SReq 1.3, SD-5) — *studio.test.js*
- [x] `vann:` prefix and namespace on every document (SReq 1.2) — *studio.test.js*
- [x] N3.js 2.13.12, one file for the browser and Node; RDF 1.2 parses (SReq 7.4, SD-8) — *studio.test.js*
- [x] Earlier project files and earlier studio output still open (SReq 7.3, 10.3, SD-9, SD-10) — *studio.test.js*
- [x] Fixtures: byte-identical copies from the kernel's assets, `npm run fixtures`, `--check` (SD-6) — *tests/kernel/fixtures.test.mjs*
- [x] ArchiMate 4.0 template from the published documents: 5,932 rules, taxonomy, 9 proposal orders, notation with 6 own shapes — *test_metamodel_studio.py*
- [x] Checks for shapes, line styles, line ends, own shapes and proposal orders (SReq 8.1) — *studio.test.js*
- [x] Generated terms declared in core and core-vis (SReq 1.5) — *test_metamodel_studio.py*
- [x] `npm test` (18), the Python tests (11) and `npm run test:kernel` (29) pass; the page renders every section of both templates and imports the published ArchiMate 4.0 with no console error
- [x] README, fixtures/README, NOTICE, the CI note

## Hierarchy editing (SReq 11, SD-12 to SD-16)

**2026-11-25: done, uncommitted, for review.** Working notes: `../../tasks/hierarchy-editing/`.

- [x] One tree for every hierarchy: an item under each of its parents, a type of another language as an anchor, rows
  that fold (SReq 11.1, SD-12) — *tests/ui*
- [x] Moves that refuse cycles; the row under the pointer says what a drop does, or why not (SReq 11.2) —
  *studio.test.js, tests/ui*
- [x] Drag and drop, with a menu and keys for every move; several rows at once (SReq 11.3, SD-16) — *tests/ui*
- [x] Relations on each element and relationship type's page, with a diagram (SReq 11.4) — *studio.test.js*
- [x] The taxonomy as a board: members in the tree, the types in no category, a grid of two dimensions (SReq 11.5) —
  *tests/ui*
- [x] The match between a category and an abstract type, computed, with fixes and offers (SReq 11.6, SD-13) —
  *studio.test.js, tests/ui*
- [x] Orders: a category's groups and types, the palette grouping, the diagram bands and the proposal orders;
  written, imported and read by the kernel (SReq 4.4–4.5, 7.2, 9.2, 9.4, 11.7, SD-14) — *studio.test.js,
  test_metamodel_studio.py, consumers.test.mjs*
- [x] Project format `/3` (SReq 10.3, SD-15) — *studio.test.js*
- [x] The Cloud Platform template orders Compute's types, groups its palette by Elements and keeps diagram bands
- [x] `npm test` (31), the Python tests (12), `npm run test:kernel` (31) and `npm run test:ui` (11) pass; every page
  renders both templates with no page error, light and dark, and at phone width
- [x] Playwright as a development dependency, `playwright@1.63.0`, the version la-gram uses (2026-11-25)
- [x] Reading and writing the `rdfs:seeAlso` from a category to its abstract type: decided on 2026-11-25, done in
  *The category link and the base* below

## The category link and the base (SReq 4.6, 11.8, 12, SD-17, SD-18)

**2026-11-25: done, uncommitted, for review.** Working notes: `../../tasks/base-metamodel/`.

- [x] A category's `standsFor`: read from `rdfs:seeAlso` to an element type, written back, renamed and deleted with
  its type (SReq 4.6, SD-17) — *studio.test.js, test_metamodel_studio.py*
- [x] Its page compares the stated type with the members, and offers to name the type the members suggest; the
  tree's badge shows the stated type first (SReq 11.8) — *studio.test.js, tests/ui*
- [x] Checks: a link to what is no element type, an empty category standing for a concrete type, and members that
  differ from the stated type's subtypes (SReq 4.6) — *studio.test.js*
- [x] The bases of a project, from its imports and the studio's templates or documents loaded in the browser
  (SReq 12.1, SD-18) — *studio.test.js*
- [x] The trees show a base's types, read only, with the project's types under them; a drop on a base type
  specializes it (SReq 12.2) — *tests/ui*
- [x] A base type's page, read only, with a way to make a subtype of it (SReq 12.3) — *tests/ui*
- [x] The categories a type has in a base, in its relations and in the base's taxonomy on the taxonomy page
  (SReq 12.4) — *studio.test.js, tests/ui*
- [x] Checks on references into a base, in the page and on the command line (SReq 12.5) — *studio.test.js*
- [x] Loading a base's documents from the Overview, kept in the browser (SReq 12.6) — *tests/ui*, with the kernel's
  ArchiMate 3.2 documents
- [x] `npm test` (36), the Python tests (13), `npm run test:kernel` (31) and `npm run test:ui` (16) pass; the
  ArchiMate 4.0 palette la-gram reads is unchanged with the links written

## The demo and the releases (SReq 10.4–10.6, SD-19)

**2026-11-25: done, and `v0.1.0` released.** Working notes: `../../tasks/demo-and-releases/`.

- [x] The engine for Node: `index.js`, the page's `window.LAStudio` without its user interface — *package.test.js*
- [x] `la-studio serve`, the page on this computer only and nothing outside its folder; `la-studio --version`
  (SReq 10.5) — *package.test.js*
- [x] `npm run build`: the npm package, packed from a copy at the build's version without the scripts and
  development dependencies; the page's zip; the demo site, with both under `packages/` and a page saying how to
  install them (SReq 10.6) — *package.test.js*
- [x] Installed from its tarball's address with npm 11: globally, in a project and with `npx`. The command, the
  engine and the page run from it — *package.test.js*; by hand over HTTP
- [x] Building a version again gives the same bytes, so the demo's copies equal the release's — *package.test.js*;
  the release's and the demo's steps rehearsed under bash
- [x] A link opens a starting point, and the Overview says where to start (SReq 10.4) — *tests/ui*
- [x] The page's icon, `favicon.svg`: the page had none, so every visit logged a failed request for one
- [x] `.github/workflows/`: `ci.yml`, `release.yml`, `demo.yml`, valid against GitHub's workflow schema, with the
  actions' current major versions
- [x] README, *Installing* and *Releases and the demo*; SReq 10.4–10.6; SD-19
- [x] On GitHub, once: *Settings › Pages › Source: GitHub Actions*; *Settings › Environments › github-pages ›
  Deployment branches and tags*, a tag rule `v*` (2026-11-25)
- [x] The first release, `v0.1.0`, and the demo checked at <https://linked-archi.github.io/metamodel-studio/>
  (2026-11-25): the release's two files, the demo's copies of them byte for byte, an install from the release's
  address, and the page with no error logged

## A2–A4 extension qualification — 2026-11-26 (SReq 12.7, 13, SD-20 to SD-22)

- [x] A3 records the base manifest IRI, language version and versioned ontology IRI in project format `/4`.
  The generator exports the additions and exact `owl:imports`. RDF reimport restores the same pin.
- [x] Studio's existing base loader checks the identity from the ontology and manifest, rejects a mismatched
  version and restores a verified base after reload. Unpinned imports keep working.
- [x] The workspace interoperability suite generates a real ArchiMate 4.0 extension via Studio's Node engine.
  Both tools load the five generated assets by IRI alongside the bundled base, share SHACL findings and
  reopen each other's saved RDF byte for byte. See `linked-archi-workspace/scripts/verify-interoperability.mjs`.
- [x] `npm run templates`, `npm test` (48), Python RDF/SHACL tests (13), `npm run test:kernel` (31),
  `npm run test:ui` (19) and `git diff --check` passed.
- [x] Package the local A2 engine and qualify it against the kernel. Add interactive base pin and form
  authoring and resolve a base from its manifest URL. See [Phase C](#phase-c-engine-and-browser-authoring-2026-11-29).

## The kernel on GitHub — 2026-11-26 (SReq 9.5, SD-7)

The kernel moved to <https://github.com/linked-archi/kernel> on 2026-11-25, and la-gram and the workspace install
its K02b candidate, `0.1.5-k02b.1`. Nothing outside this repository changed.

- [x] The archive in `tests/kernel/`, the same bytes la-gram and the workspace install (SHA-256 `f37701a7…`, as the
  kernel's `tasks.md` records), in place of the tarball of 2026-11-20 in the kernel's folder. `npm install`
  changed the kernel, Oxigraph from 0.5.13 to the kernel's 0.5.11, and added the two type packages the kernel names
- [x] `npm run fixtures`: core 0.7.0, core-vis 0.10 and ArchiMate 4.0's ontology of 2026-11-22. `npm run templates`:
  five of ArchiMate 4.0's relationship types gain their domain and range
- [x] The kernel checks in CI, after the steps that need no packages (`ci.yml`). Rehearsed from a clean copy of
  what Git holds: `npm ci`, then the 31 checks pass
- [x] Neither package carries the archive: the npm package and the page's zip have the files they had
- [x] The ArchiMate 4.0 extension the workspace's interoperability checks generate with this engine is the same
  bytes before and after
- [x] `npm test` (48), the Python tests (13), `npm run test:kernel` (31), `npm run test:ui` (19) and
  `git diff --check` pass

## The kernel's 0.1.5 — 2026-11-28 (SReq 9.5, SD-7)

la-gram and the workspace install the kernel's local `0.1.5` release. Its archive of 2026-11-28 adds the property
catalog's per-type use counts and values, a property's range datatype, the order by namespace, and custom
properties and their rename, the order by prefixed name, links by properties from outside, and the count over a concept's kind (the kernel's
KReq 4.8–4.12, KD-9 to KD-17: conversion between custom and vocabulary properties, values that identify one concept,
a finding's value). The studio follows them onto the same bytes.

- [x] The archive in `tests/kernel/`, the same bytes la-gram and the workspace install (SHA-256 `c4e21b8e…`, as
  the kernel's `tasks.md` records; it replaces the earlier repacks, `72456ae1…`, `8472ce5f…`, `8123ea74…`,
  `04dc594b…`, `38b1a395…`, `c5c63bbc…`, `1f25f02a…`, `e35c1042…`, `1ad54496…`, `b0f125f6…` and `c6e09a82…`). `package.json` and the lockfile name it. Against `0.1.5-k02b.1`, `npm install` changed nothing else
- [x] `npm run fixtures -- --check`: the fixtures match the kernel's assets, so the templates are unchanged
- [x] `npm test` (48), the Python tests (13), `npm run test:kernel` (31) and `git diff --check` pass. The page is
  unchanged, so `npm run test:ui` was not run

## The kernel's 0.1.5, repacked — 2026-11-29 (SReq 9.5, SD-7)

la-gram and the workspace install the kernel's `0.1.5` repacked twice on 2026-11-29: with core 0.8.0's multiplicity
on a relationship's ends, then with ArchiMate's order of proposal from internal active structure to a service
(Realization, Serving, Assignment) and the interface flow questions. The studio follows them onto the same bytes.

- [x] The archive in `tests/kernel/`, the same bytes la-gram and the workspace install (SHA-256 `7a095263…`, as the
  kernel's `tasks.md` records; it replaces `c4e21b8e…`). Against that archive `npm install` changed only the
  lockfile's integrity
- [x] `npm run fixtures`: core 0.8.0, and ArchiMate 4.0's ontology of 2026-11-27, taxonomy and manifest.
  `npm run templates`: the ArchiMate 4.0 template gains the source and target multiplicity attributes and
  `ActiveStructureServiceProposalOrder`
- [x] The checks count ten proposal orders in the published ArchiMate 4.0, and the import and the round trip keep the
  new one, its members and what it applies to
- [x] `npm test` (48), the Python tests (13), `npm run test:kernel` (32) and `npm run test:ui` (19) pass
- [x] Repacked again the same day, `6a209139…`, with ArchiMate's principle shapes, the kernel's shape switches and the kernel's
  interoperability fixture, which the studio does not copy: la-gram installs the same bytes, and the workspace
  will. `npm install` changed only the lockfile's integrity; `npm run fixtures -- --check`: the fixtures match,
  so the templates are unchanged. `npm test` (48) and `npm run test:kernel` (32) pass

## Known limitations

- **Import keeps what the project model holds.** From a published set it drops icons (`arch:prefVisNotation`,
  `arch-vis:iconSymbol`), alternative styles, rendering modes and default sizes, presentation contexts, element and
  principle shapes, relationship tables, the source attribution on classes, ArchiMate 4.0's strength
  collections, which two relationship categories link to with `rdfs:seeAlso`, a relationship's super-property in
  core (ArchiMate 4.0's `serves` is an `arch:dependencyOf` since core 0.7.0), and forms other than the studio's
  own (SD-22). In a host's page, a revision of such a set is refused rather than edited (SD-23).
- **Import lists a project's parts by IRI.** A set written in another order, as the studio writes its author's,
  comes back in IRI order the first time, with the same statements (SD-23).
- **Use the project file for additional label languages.** The page edits labels in the project's language
  and keeps the other language-tagged values (SReq 13).
- **Drag and drop needs a mouse or a pen.** On a touch screen a list scrolls instead, and a row's menu moves it.
- **Subtypes have no order of their own:** element and relationship subtypes are listed by name, catalog categories
  in the order they were made.
- **The page's checks run locally,** with Playwright and a browser, not in CI. On Node 22.22, `npm run test:ui`
  stops at once: `node --test` takes `tests/ui/` for a module. `node --test tests/ui/studio.ui.test.js` runs them.
- **The page's zip is not compressed,** 965 KB: the studio's zip writer stores its entries, as the asset set's
  export does.
- **A new kernel release is taken by hand** (SReq 9.5, SD-7): its exact version in `package.json` and the lockfile,
  then `npm run fixtures` and `npm run templates`. Take it once it is on npm: a build installed before can differ,
  as 0.1.6's did, and `npm ci` then stops at its integrity.
- **An imported own shape is previewed as its fallback shape.**
- **`templates/templates.js` is 362 KB**, most of it ArchiMate 4.0's 5,932 rules, and the page loads it at start.
- **la-gram takes one uploaded file at a time.** A set that is not yet published is uploaded document by document,
  the manifest last (README, *Using the result in la-gram*).
- **A base's rules are compared only when the studio carries the base** (SD-25). A base loaded in the browser, or a
  host's, keeps no rules (SD-18), so the page compares a relationship type's rules with none of its.
- **The shapes over direct predicates do not count subtypes** (SReq 3.2). Each source type's node shape names the
  predicates of its own rules and gives every other predicate `sh:maxCount 0`; as it targets its class, it binds
  every subtype too, so a direct triple a subtype's rules allow, or one between ArchiMate 4.0 types under the
  `arch:ModelConcept` shape of its junction pairs, is rejected while the qualified link passes. Found on
  2026-12-17; to decide as a change of its own, with a test of direct triples.

## Change log

- **2026-12-17. Rules within those above (SReq 8.1, 12.8, SD-25).** A relationship type's rules are compared with
  those of the nearest type above it that has rules, in the project or in a base the studio carries, such as
  `am4:Composition`, which takes Aggregation's; a pair is within them when a subtype of theirs, as `sh:class` reads
  them. The check compared a parent in the project only, name by name, before. It knows core's types and the
  languages a base extends in turn, counts a type of those that is not defined, and leaves a type held to rules above
  it out of *Not constrained by any rule*; SReq 3.4 and the shapes document's description say so. *js/lint.js,
  js/generator.js, js/app.js, scripts/cli.js, packages/engine/index.cts, tests/studio.test.js, README.md*
- **2026-12-16. npm from the release workflow (SReq 10.5, 10.6, SD-24).** A release stages its npm package on npm
  as `@linked.archi/metamodel-studio`, by trusted publishing with provenance, as the kernel's workflow does; the
  reviewer of the environment `npm` approves the run, and a maintainer the staged version on npm. 0.3.0 was
  published by hand from the release's file. *release.yml, README.md*
- **2026-12-15. The studio in a host's page (SReq 14, SD-23, SD-24).** `index.html?host` opens a new extension, or
  the next revision of one, for the page that frames it, over one message port, and hands back the Turtle it
  generates, with what the platform would refuse said while editing. A revision opens only when importing and
  generating it again states it exactly. The npm package is `@linked.archi/metamodel-studio`, with the contract
  `host.d.ts`. The importer reads a set's slug from its ontology's file name and its documents from its manifest.
  *js/app.js, js/importer.js, host.d.ts, styles.css, package.json, scripts/build.js, release.yml, tests*

- **2026-12-04. Verified the npm kernel pin (SReq 9.5, SD-7).** Added a test for the exact registry install and
  documented how to publish the shared engine. The Studio and packed-engine suites pass on kernel 0.1.6.

- **2026-12-03. Kernel 0.1.6, from npm (SReq 9.5, SD-6, SD-7).** The kernel checks, locally and in CI, install
  `@linked.archi/kernel` 0.1.6 from npm, pinned exactly; they took 0.1.5 from its archive in `tests/kernel/`, which
  is removed. The fixtures are its copies: its core ontology spells *realization* and *realized*, and the templates
  are unchanged. The open question of installing the kernel from a registry is gone. *package.json, ci.yml,
  fixtures/core*

- **2026-11-30. The kernel checks on the kernel's 0.1.5, repacked again (SReq 9.5, SD-7).** The archive in
  `tests/kernel/` is the one la-gram installs, with the kernel's validation after an edit, property suggestions and
  unloading a metamodel made fast on a large model, and a model's graphs as the converters fill them. The fixtures
  and the templates are unchanged. *tests/kernel,
  tests/studio.test.js*

- **2026-11-29** — Prepared the engine for the `@linked.archi` npm organization and ran the Studio
  and packed-engine checks with both packages in that scope.

- **2026-11-29. Public npm engine preparation (A2).** The engine pack command prepares a public
  archive for the selected registry. Qualified the local install and publication dry run.

- **2026-11-29. Phase C engine and Studio authoring (A2–A4).** The typed engine packs the Studio modules.
  The browser pins a base, loads it from a manifest and authors grouped forms. An additions-only extension
  can be imported using its manifest and ontology.

- **2026-11-29. The kernel checks on the kernel's 0.1.5, repacked (SReq 9.5, SD-7).** The archive in `tests/kernel/`
  is the one la-gram and the workspace install. The fixtures follow it: core 0.8.0, ArchiMate 4.0's ontology with
  multiplicity, and its taxonomy and manifest with a tenth order of proposal, from internal active structure to a
  service. The ArchiMate 4.0 template follows the fixtures. *tests/kernel, tests/studio.test.js,
  tests/test_metamodel_studio.py*

- **2026-11-28. A form's field from another vocabulary, checked in la-gram's terms (SReq 9.6).** A field whose
  path is a property no loaded vocabulary declares (`https://schema.org/about`) is offered for the form's types
  when a property is added in la-gram, and required as the field asks. The kernel checks prove it, and the README
  says how to write one. *tests/kernel/consumers.test.mjs*

- **2026-11-28. The kernel checks on the kernel's 0.1.5 (SReq 9.5, SD-7).** The archive in `tests/kernel/` is the
  `0.1.5` la-gram and the workspace install, in place of the `0.1.5-k02b.1` candidate. It carries the kernel's
  per-type property use counts and values, a property's range datatype, and custom properties. The fixtures match
  its assets, and the templates are unchanged. *tests/kernel*
- **2026-11-26. The kernel checks on the kernel's K02b candidate, and in CI (SReq 9.5, SD-7).** The kernel moved to
  GitHub on 2026-11-25. Its archive, `0.1.5-k02b.1`, is in `tests/kernel/`, the same bytes la-gram and the
  workspace install; the checks had used a tarball of 2026-11-20 in the kernel's folder, which CI could not reach.
  The fixtures follow it, core 0.7.0, core-vis 0.10 and ArchiMate 4.0's ontology of 2026-11-22, and so does the
  ArchiMate 4.0 template: five relationship types gain their domain and range. Import drops what core 0.7.0 gives
  `serves`, a super-property in core (*Known limitations*). *ci.yml, tests/kernel*
- **2026-11-26. Pinned bases, forms and labels in other languages, in the engine (SReq 12.7, 13, SD-20 to SD-22).**
  Project format `/4`. A pin names a base's manifest, language version and versioned ontology: the output imports
  that ontology, and its manifest requires the base. Forms are SHACL property groups and node shapes in the shapes
  document. Element types and categories keep their labels in other languages. All three are written in the
  project file for now. The workspace's interoperability checks generate an ArchiMate 4.0 extension with the
  engine, and la-gram and the workspace both load it. *studio.test.js, test_metamodel_studio.py, tests/ui*
- **2026-11-25. The repository stays on GitHub (SD-11).** The move to GitLab is dropped before it was made.
  `.gitlab-ci.yml` is removed, with its deploy beside la-gram; its checks run in `ci.yml`, and the page is served
  by GitHub Pages. The README's links to GitLab are gone. Where the engine is published is open again, for A2.
- **2026-11-25. The release's install check takes its tarball as a file.** npm read `dist/<name>.tgz` as a GitHub
  repository, so the first run of `release.yml`, for `v0.1.0`, failed before making the release. *release.yml*
- **2026-11-25. The demo and the releases (SReq 10.4–10.6, SD-19).**
  - **A demo on GitHub Pages,** built by `demo.yml` from each release and by hand: the page, a link to each
    starting point, a note on where to start, and under `packages/` the release's two files. *tests/ui*
  - **Two packages on each release:** the npm package, with `la-studio`, the engine for Node and the page, which
    `la-studio serve` serves; and the page as a zip. Both install from their address, with no registry.
    *package.test.js*
  - **CI on GitHub:** the Node and Python checks, the command line and the build. *ci.yml*
- **2026-11-25. The category link and the base (SReq 4.6, 11.8, 12, SD-17, SD-18).**
  - **A category keeps the type it stands for,** `standsFor`, read from and written as `rdfs:seeAlso`, as the
    published ArchiMate 4.0 taxonomy links its 14 categories to their classes. Its page compares that type with the
    members. *studio.test.js, test_metamodel_studio.py, tests/ui*
  - **A metamodel that extends another shows it:** its types in the trees, read only, with the project's under them;
    a page for each; the categories the project's types have through them; checks on references into it; and its
    documents loaded from the Overview when the studio does not carry it. *studio.test.js, tests/ui*
- **2026-11-25. Editing hierarchies and classification (SReq 11, SD-12 to SD-16).**
  - **Trees** for element types, relationship types, taxonomy categories and the viewpoint catalog: an item under
    each of its parents, a type of another language as an anchor. The element tree had listed a type under its first
    parent only, so ArchiMate 4.0's domain types showed empty; the relationship list had indented subtypes under the
    wrong rows. *tests/ui*
  - **Drag and drop, menus and keys** for every move (`tree.js`), each through a new engine function in `core.js`.
    *studio.test.js, tests/ui*
  - **Relations** on each type's page, with a diagram. *studio.test.js*
  - **The taxonomy as a board,** with a grid of two dimensions and the match between categories and abstract types
    worked out from membership. *studio.test.js, tests/ui*
  - **Orders written and read:** thesaurus arrays under categories, the palette grouping and the diagram group order;
    project format `/3`. Importing ArchiMate 4.0 and generating it again now gives la-gram the published palette.
    *studio.test.js, test_metamodel_studio.py, consumers.test.mjs*
- **2026-11-22. The repository moves to GitLab (SD-11).** A public project beside la-gram, with a push mirror to
  GitHub for visibility. The engine becomes `packages/engine` here and is published to the project's package
  registry. `.gitlab-ci.yml` replaces GitHub Actions, and the page is deployed beside la-gram at
  `https://app.linked.archi/metamodel-studio/`; no GitHub Pages.
- **2026-11-22. Platform decision PD-16 proposed.** The draft moved to `linked-archi-platform/docs/decisions.md`;
  the platform's `docs/plan.md` lists this plan's steps as tickets A1–A4, F05 depends on A3, and K02 is frozen from
  A2's calls too. The workspace's Req 14.2–14.3 and W08 follow it. The kernel's K02 list is still to follow
  (`../../tasks/metamodel-authoring-decision/`).
- **2026-11-21. A1: aligned with core 0.6.0, core-vis 0.9 and the kernel.**
  - **Notation** in core-vis terms: each descriptor's `arch-vis:Style` has the shape type and colours, or a
    relationship's line style, both line ends and colour; figures core-vis lacks are own `arch-vis:ShapeType`s
    (cylinder and folder built in); octagon added; the document imports core-vis. la-gram, which kept only the
    colours before, now reads every shape, line and line end. *tests/studio.test.js, tests/kernel/consumers.test.mjs*
  - **Proposal orders** as `skos:OrderedCollection`s named from the manifest with
    `arch:relationshipProposalOrder`, any number, general or scoped; edited on the Taxonomy page. la-gram read none
    before. *studio.test.js, consumers.test.mjs, test_metamodel_studio.py*
  - **Headers:** the taxonomy is a plain concept scheme; every document declares its `vann:` prefix.
    *studio.test.js*
  - **Import:** N3.js 2.13.12 (RDF 1.2), the published notation, own shapes and proposal orders, and the studio's
    earlier terms. Importing the published ArchiMate 4.0 now keeps its 44 shapes and 9 proposal orders, as the
    kernel reads them. *studio.test.js, consumers.test.mjs*
  - **Project format `/2`**, migrating `/1` on open. *studio.test.js*
  - **Fixtures** replaced by byte-identical copies of the published core, core-vis and ArchiMate 4.0
    (`npm run fixtures`); the stale extracts and the unused ArchiMate 3.2 and `shapes.ttl` extracts removed. The
    ArchiMate 4.0 template is built from them, rules included, with no error-level finding.
    *tests/kernel/fixtures.test.mjs, test_metamodel_studio.py*
  - **Checks** for unknown shapes, line styles and line ends, own shapes without an outline, and proposal orders.
    *studio.test.js*
  - **Kernel checks** (`npm run test:kernel`): Vitest and the kernel's tarball as development dependencies.
- **2026-11-21. Working documents.** `.agents/` written from the analysis of the studio against la-gram, the kernel,
  linked-archi-meta and the workspace; the plan A1–A4 agreed; the platform decision drafted.
