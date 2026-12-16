# The studio in a host's page

## Goal

The workspace's Administration → Metamodel sets frames the studio's own page to start a new extension of a
workspace's metamodel, or to edit the next revision of one of its sets. The page opens from documents the host gives
it, keeps nothing in the browser, and hands back the generated Turtle, which the host publishes through its existing
steps. Platform decision PD-21 (accepted on 2026-12-15 in `linked-archi-platform/docs/decisions.md`) supersedes
PD-16's "W08 builds its screens on the engine": one editor, the studio's, rather than a second one on the engine.

Requirement 14 in `../../specs/studio/requirements.md`; decisions SD-23 and SD-24 in `../../specs/studio/design.md`.

## Decisions

Decision confirmed on 2026-12-15:

- **The studio's own page, framed by the host,** on the host's origin and connected by a message channel, as
  la-gram's editing session is framed by the workspace. Not new screens on the engine, and not a link out with a
  download and an upload between.
- **Extensions only,** as PD-16 has it. A whole language is made in the studio on its own.
- **A host mode in the page,** changed in this repository's working tree, nothing committed or published:
  - it opens from documents the host gives it, as an extension only;
  - it keeps nothing in the browser;
  - it hands back the generated files;
  - it has a typed message contract.
- **The npm package is `@linked.archi/metamodel-studio`,** the package `npm run build` packs today under the name
  `linked-archi-metamodel-studio`. The host installs it from npm by exact version. 0.3.0 was published on npm by
  hand on 2026-12-16; from the next release, `release.yml` stages each one there (decision confirmed on 2026-12-16,
  SD-24).
- **The order:** the host mode and PD-21 first; the workspace's and the platform's parts after them.
- **The next release is `0.3.0`,** the first under the new name: it adds the host mode and renames the package.
  `package.json` and the lockfile name it.
- **The names below,** as they were proposed.

## How it works (SD-23)

- `index.html?host` starts the host mode. The page waits for one message from the window that frames it, on the
  same origin, carrying a message port; everything after that goes over the port.
- The host gives the address its sets are under, the documents of the language the extension extends (its base),
  and for a revision the latest revision's documents. A new extension starts blank, pinned to the base, at
  `<address><extension>/<language version>/`.
- A revision opens only when importing it and generating it again states exactly what it did:
  `importer.roundTrip`. Import drops what the project cannot hold (`tasks.md`, *Known limitations*), and a revision
  that lost it would still pass the platform's revision rules, which protect terms, not every statement.
- The host's own buttons take the files or cancel. The page tells the host after each change whether the project
  changed and what stops it taking the files: an invalid address segment, an error in Checks, documents that
  changed under the version the revision published.

## Names

Proposed with the work and confirmed on 2026-12-15:

- The parameter `?host`.
- The window message's type `metamodel-studio:open`, and the port messages `ready`, `refused`, `state`, `collect`,
  `files` and `blocked`.
- The types in `host.d.ts`: `StudioHostOpen`, `StudioHostDocument`, `StudioHostRequest`, `StudioHostReply`,
  `StudioHostProblem` and `StudioHostProblemKind`; the open message's fields `address`, `base`, `revision`, `draft`,
  `published` and `theme`; the problem kinds.
- The engine's `importer.compareDocuments`, `importer.roundTrip` and `importer.setTerms`.

## Status

- [x] The engine: `compareDocuments`, `roundTrip` and `setTerms`, typed in `packages/engine/index.cts`; the engine's
  `tsc` passes. The three starting points come back exactly; the published ArchiMate 4.0 does not (28,691
  statements dropped, 21,242 added).
- [x] Two importer fixes the round trip needed, each with a test that fails without it: the slug of a set at a
  platform address, read from the ontology's file name; a set that leaves documents out, read from its own manifest.
- [x] The page's host mode, and `host.d.ts`.
- [x] The package renamed; the built package publishable on npm, the repository's `package.json` still private;
  `release.yml` attaches the new file name.
- [x] Tests on 2026-12-15: `npm test` 55 (the comparison, the round trips, `setTerms`, and a host's TypeScript
  against the contract in the installed package); `npm run test:ui` 25, 6 of them in a host's page under a strict
  content security policy; the Python tests 13; `npm run test:kernel` 33. `npm run templates` leaves the templates
  as they were.
- [x] `requirements.md` (Requirement 14, 10.1, 10.5), `design.md` (SD-23, SD-24, SD-19, open questions), `tasks.md`,
  `plan.md`, `conventions.md`, the README.

## Findings

- The importer lists types, relationships, attributes and viewpoints by IRI, so the first round trip of a set
  written in its author's order gives the same statements in another order; after one pass the bytes stay the
  same. The page says so when that is the only change, and the revision takes a new version.
- The page checks the platform's address and revision rules while editing, but it knows only the revision the host
  gave it; the platform checks the files again when it takes them.

## To continue

- `0.3.0` is released (tag `v0.3.0`) and on npm since 2026-12-16, the release's file byte for byte; the workspace
  can pin it. The next release goes to npm through `release.yml` (`tasks.md`, *npm from the release workflow*).
- The engine package's next version, for the three new importer calls: 0.1.0 on npm has none of them.
- The workspace's side (the two actions, the frame, its texts) and the platform's (serving the page with its own
  content security policy) are theirs, after this.
- What the host mode does not cover yet: the form controls of A4 (`../../specs/studio/plan.md`), and the workspace's
  tag groups and subscription roles.
