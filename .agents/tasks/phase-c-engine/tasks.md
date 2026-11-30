# Tasks

- [x] Pack the TypeScript engine and check a clean consumer install.
- [x] Author a pinned extension and grouped SHACL field in the Studio browser.
- [x] Load and qualify the same extension in both modelling tools.
- [x] Record the qualified archive and checks.
- [x] Prepare the public npm archive.
- [ ] Qualify its release when published.

## Verification, 2026-11-29

- Two builds of `@linked-archi/metamodel-engine@0.1.0` produce the same archive,
  SHA-256 `dcbaa7086e6419d80d7f237f6606d523f725faeeea1bae1a24d8fb70c6c5bed5`.
  A clean offline install in a TypeScript consumer generates and reimports a project in Chromium.
- The Studio's 49 Node tests, 13 Python tests, 32 kernel checks on the packed engine, 19 Studio browser
  checks and site build pass. The published-manifest browser case rejects a mismatching pin, follows
  the manifest to the versioned ontology and taxonomy, and keeps the pin on reload.
- Workspace `test:interop` authors a subtype and required, grouped SHACL field in Studio. The downloaded
  Turtle files agree byte for byte with the packed engine. The two apps load those exported bytes, see
  the same required-field finding and save the same canonical RDF after each field edit. The bundled
  ArchiMate 4.0 ontology, manifest and taxonomy match the Studio fixtures byte for byte.
- Studio qualification uses its installed kernel `0.1.5` archive `3fa26abd…`. The workspace and isolated
  la-gram `9ef80f9` use the matching `2001d3a8…` archive for the two-app check.

## Phase C release review, 2026-11-29

- [x] Rebuild the same engine digest on the current `6a209139…` kernel pin. The clean engine install,
  site build, 49 Node tests, 13 Python tests, 32 kernel checks and 19 Studio browser checks pass.
- [x] Run the browser authoring case with that kernel in the workspace and la-gram `b2a582b`. Both consume
  the downloaded assets and round-trip the field edits. See the
  [release review](../../../../linked-archi-workspace/.agents/tasks/phase-c-release/tasks.md).

- [x] The public npm engine archive passes a clean install, 32 kernel checks and the npm publication
  dry run. SHA-256 `bf7ce1b14f8f267538ee34401d043930ef4852f764277a9874d214f78ca6bb4e`.

## Current @linked.archi candidate, 2026-11-29

- [x] `@linked.archi/metamodel-engine@0.1.0`, SHA-256
  `328a554f70590a8cbb7f8d089346122def2278b322a5b57e4f7e132993bf3540`, passes the public npm dry
  run and all 32 kernel checks in the installed-archive consumer.

The [Studio README](../../../README.md#publish-the-shared-engine) documents the engine's npm
release steps and identifies the standalone Studio artifacts published by the tag workflow.
The 2026-11-30 engine repack matches the reviewed archive byte for byte.
