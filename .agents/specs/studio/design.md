# Design: Metamodel Studio

## Overview

```mermaid
flowchart LR
    Host["a host's page (host.d.ts)"] -. "one message port" .-> UI
    UI["app.js: the page"] --> Core
    CLI["scripts/cli.js"] --> Core
    Node["index.js: the engine for Node"] --> Core
    subgraph Engine["engine: no DOM, browser and Node"]
        Core["core.js: project model, namespaces, ids, notation vocabulary"]
        Gen["generator.js: project to Turtle"]
        Imp["importer.js: Turtle to project (N3.js)"]
        Lint["lint.js: checks"]
    end
    Core --> Gen
    Core --> Imp
    Core --> Lint
    Gen --> Set[("asset set: six Turtle documents")]
    Set --> Imp
    Set -. tests/kernel .-> Kernel["@linked.archi/kernel: what la-gram and the workspace read"]
```

The project file is the editable source. The generator writes the asset set from it; the importer reads any
Linked.Archi documents back into a project. The kernel checks close the loop: they load a generated set the way
la-gram does and compare what the kernel reads with the project.

Each release carries the page, the command line and the engine as packages, and the demo runs on GitHub Pages
(SD-19). A host's page can frame the page, open an extension in it and take the Turtle it generates (SD-23).

## Key design decisions

- **SD-1 One engine for the browser and the command line.** The engine modules are UMD and have no DOM, so the
  CLI, the tests and the page run the same code.
- **SD-2 Notation names in the project, core-vis IRIs in the documents.** The project stores the studio's names
  (`rounded-rectangle`, `dashed`, `open`); `core.js` maps them to core-vis individuals both ways.
  - **Everything visual is on the descriptor's `arch-vis:Style`:** shape, colours and, for a relationship type, its
    line style and both line ends.
  - **Why the style.** core-vis gives the colours `rdfs:domain arch-vis:Style`. A relationship's colour therefore
    has to be on a style, and the kernel reads a relationship's line and ends from its style as well as from the
    descriptor. One place keeps the reading simple.
  - **Two line ends.** core-vis decorates each end (`sourceDecor`, `targetDecor`), and a diamond or a dot belongs at
    the source. A project's earlier `arrow` is its target end (SD-9).
- **SD-3 Figures core-vis does not draw are the notation's own shapes.** Cylinder and folder are built in: when an
  element uses one, the notation document declares it as `<prefix>not:Cylinder` or `<prefix>not:Folder`, with a
  core fallback and path templates. A project may define more (`project.shapes`), and import keeps the own shapes
  of a published notation. This is how the C4 notation declares its cylinder and the ArchiMate 4.0 notation its
  folder; la-gram draws them, or their fallback.
- **SD-4 Proposal orders are ordered collections named from the manifest.** Each is a `skos:OrderedCollection` in
  the taxonomy document, and the manifest names each with `arch:relationshipProposalOrder` (core 0.6.0). The
  general order has no `arch:domainIncludes` or `arch:rangeIncludes`. A project holds any number
  (`project.proposalOrders`), with ids in the taxonomy namespace.
- **SD-5 The taxonomy document is a plain concept scheme.** The workspace's ontology conventions say a taxonomy is
  never an `owl:Ontology`, and no published taxonomy is. Its metadata goes on the scheme: `vann:`, `dct:` and
  `owl:versionInfo`, which is an annotation property; no `owl:imports` or `owl:versionIRI`.
- **SD-6 Fixtures are byte-identical copies of published documents.** `npm run fixtures` copies them from the
  installed `@linked.archi/kernel` package, whose `assets/` are byte-identical to meta.linked.archi;
  `npm run fixtures -- --check` compares them. The fixtures are committed, so CI, the Python tests and
  `npm run templates` need neither the kernel nor the network.
- **SD-7 The kernel checks are a development dependency.** `tests/kernel/` uses Vitest and `@linked.archi/kernel`
  from npm, its exact version in `package.json` and the lockfile, so the checks and the fixtures name one release.
  `tests/kernel/kernel-pin.test.mjs` checks the version and the lockfile's registry URL against the install.
  The page, the CLI and `npm test` stay dependency-free. CI installs the packages in its last step and runs the
  kernel checks. Before the switch to npm, the kernel came from an archive in `tests/kernel/`. Before
  2026-11-26, the archive lived in the kernel checkout beside this repository, outside CI's checkout.
- **SD-8 The Studio's standalone parser.** The page loads `vendor/n3.min.js` as a script. The standalone CLI
  resolves the importer's `#studio-n3` to `js/n3-node.js`, which reads the same file. The separate engine
  package resolves that import to its pinned `n3` dependency.
- **SD-9 Earlier files stay readable.**
  - `core.normalize` migrates format `/1` project files: `proposalOrder` becomes one general order, and a
    relationship style's `arrow` becomes its `target`.
  - The importer also reads the studio's earlier notation terms (`archvis:shape`, `archvis:arrowHead`, literal line
    styles) and `arch:RelationshipProposalOrder`.
- **SD-10 Project format `/2`.** It adds `proposalOrders`, relationship styles with `source` and `target`,
  `shapes`, and `meta.notationSetName`. The notation set's name is kept from an import, so a published set keeps
  its IRI, for example `am4not:ArchiMate40StandardNotation`.
- **SD-11 The repository stays on GitHub.** It is public at `github.com/linked-archi/metamodel-studio`, with its
  issues, pull requests, CI, releases and demo (SD-19). Decision confirmed on 2026-11-25. A move to GitLab, decided
  on 2026-11-22, was dropped before it was made: its project had not been created, and the studio had begun to
  release and run its demo from GitHub. The pipeline written for the move, with its deploy beside la-gram, is
  removed.
  - **The engine lives here.** `packages/engine` declares the TypeScript entry. Its archive contains the
    same core, generator, importer and lint modules the page and CLI use (PD-16, A2).
  - **The engine targets public npm.** The owner selected it on 2026-11-29. The A2 pack command uses
    `--public-npm` to set the registry and visibility on the staged manifest. A clean consumer can
    install the released engine by name and version.
  - **The page is served by GitHub Pages.** Serving it beside la-gram as well would need a deploy job here, with an
    SSH key in GitHub's secrets. Nothing asks for that yet.

- **SD-12 A tree row is an item under one parent.** An element type with two parents has two rows, and choosing one
  highlights the other (SReq 11.1).
  - **A gesture names the parent it is about.** Moving a row replaces that parent with the target, in its place;
    with Alt, the target is added; dropping on *Element* takes the parent away. A row's key is its parent row's key
    and its id, so the page can tell the rows of one item apart, keep the one chosen, and follow a row a key moved.
  - **A parent of another language is an anchor.** It heads the project's subtypes of it and takes drops, but it is
    not the project's to move.
  - **Why.** The tree used to list a type under its first parent only. In ArchiMate 4.0, 29 types have two parents,
    so the six domain types showed as empty roots.
- **SD-13 The match between a category and an abstract type is computed.** A category matches an abstract type when
  its concrete element types, its sub-categories' included, are exactly the type's concrete subtypes; it is close
  when they share at least two and three quarters of the two together (SReq 11.6).
  - **Why computed.** In ArchiMate 4.0, 16 of the 21 element categories hold exactly the subtypes of one abstract
    type: the taxonomy repeats the class hierarchy. Working the match out needs no field and no name for one, follows
    every rename, and judges by structure, as the kernel infers taxonomy dimensions by structure too. No name is
    compared.
  - **Offers come from exact matches only,** as they were before the change, so a near match never prompts a
    change. Classifying in a sub-category, or specializing a subtype, covers the broader offer.
  - **Beside the stated link.** Where a category names its type (SD-17), the page compares the members with that
    type, and the worked-out match only says when the members point at another.
- **SD-14 A category's order is written only when it has one of its own; the names are ArchiMate 4.0's.**
  - **The array** is `<Category>Order`, `iso-thes:superOrdinate` the category, its `skos:memberList` every narrower
    concept once, sub-categories first (SReq 4.4). The kernel reads it to order la-gram's palette.
  - **Why only where set.** The kernel lists a group with no array by name. Writing an array for every category
    would freeze into la-gram's palette whatever order an import happened to give.
  - **Names.** `<Category>Order`, `PaletteGrouping` and `DiagramGroupOrder` are the names the published ArchiMate 4.0
    taxonomy gives them, so importing it and generating it again gives the same IRIs. An imported palette grouping or
    diagram group order keeps its own id, label and notes, and an imported array its label.
  - **Two lists per category,** `categoryOrder` and `memberOrder`, because sub-categories and types live in two
    namespaces: renaming and deleting reach each through its scope.
  - **The top level** has no category to hold an order. It keeps the project's order, and the palette grouping says
    which dimension la-gram's palette is grouped by.
- **SD-15 Project format `/3`.** A category has `standsFor`, `categoryOrder`, `memberOrder` and `orderLabel`; the
  taxonomy has `paletteGrouping` and `diagramGroupOrder`. `core.normalize` migrates `/1` and `/2`. `standsFor` joined
  `/3` before `/3` was published, so the format did not change again.
- **SD-16 The page's trees are plain DOM, in `tree.js`, with la-gram's gestures.**
  - **Gestures.** A drag starts after the pointer moves a few pixels with the button down. The row under it says what
    a drop would do, or why not; a folded row it rests on unfolds; Escape stops it. Ctrl or Cmd and Shift choose
    several rows. These are the gestures of la-gram's model explorer. On a touch screen the list scrolls, and a
    row's menu moves it.
  - **One change, three ways.** Each drop target decides itself what a drop does, and the change is an engine
    function in `core.js`. A drag, a menu item and a key call the same function, so every drag has a menu and a key
    (principle 6).
  - **Why no framework.** The page runs from disk with no build (principle 4). Why the engine: the workspace's
    Administration screens need the same moves (PD-16).
  - **What a viewer folds,** the taxonomy's view and whether relations show are kept in the browser, not the project.
  - **The page's checks** (`tests/ui/`) drive Chrome or Playwright's Chromium through Playwright, a development
    dependency. They run locally: the CI image has no browser.

- **SD-17 A category keeps the type it stands for.** `standsFor` is one element type, the project's or a base's, read
  from and written as `rdfs:seeAlso` from the category (SReq 4.6). Decision confirmed on 2026-11-25.
  - **Why.** The published ArchiMate 4.0 taxonomy states it ("linked via rdfs:seeAlso on each SKOS concept pointing
    to its corresponding OWL class"), and import dropped it. Keeping it makes the link explicit where a language
    publishes one, and round-trips the published set.
  - **Only an element type.** ArchiMate 4.0 also links two relationship categories to its strength collections with
    `rdfs:seeAlso`; those, and links to documents, stay out.
  - **What the kernel does with it.** It reads a concept with nothing under it that stands for a class as that
    class, and leaves abstract classes out of the palette. So an empty category that stands for a concrete type
    appears in la-gram as that type, and the checks say so.
  - **Renaming and deleting reach it:** it is a reference in the concept namespace (`SCOPES`).
- **SD-18 A base is shown, never stored or changed.** A project names the languages it extends by its imports, and
  may pin one to a version (SD-21); the studio shows each one it has (SReq 12). Decision confirmed on 2026-11-25.
  - **Where a base comes from.** ArchiMate 4.0 is the studio's own template, built from the published documents.
    Any other is loaded from its documents and kept in that browser: its types, attributes and taxonomy, not its rules
    or viewpoints. The kernel bundles ArchiMate 3.2 and 4.0 and no other language a project extends today.
  - **How it is shown.** `core.withBases` adds a base's types to a copy of the project as outside concepts, named
    `prefix:id`, with their parents, definitions and categories. The page's trees, pages, pickers and relations read
    that copy; the generator and the project file never see it. The checks compare references with a base, and a
    relationship type's rules with a base's rules when the studio carries it (SD-25).
  - **Read only.** A base type takes drops and makes subtypes; it is never dragged, renamed or deleted, and the
    project's types are not classified in a base's categories: they are shown in them through the base types they
    specialize.
  - **Why not stored.** The imports say enough to find a base, and a pin says which version (SD-21). Neither copies
    anything of the base into the project.

- **SD-19 A demo on GitHub Pages, and the studio as packages on each release.** Asked for on 2026-11-25, when
  nothing served the page yet (SReq 10.4–10.6).
  - **As rdf2docs publishes.** `ci.yml` runs on every push and pull request. `release.yml` runs on a tag
    `v<major>.<minor>.<patch>`: it attaches both packages to a GitHub release, then calls `demo.yml`, which also
    runs by hand, and stages the npm package on npm (SD-24). A release made with the workflow's token starts no
    other workflow, so the demo is called, not triggered.
  - **Two packages.** The npm package, `@linked.archi/metamodel-studio` (SD-24; `linked-archi-metamodel-studio` up
    to 0.2.0), has the `la-studio` command, the engine for Node, the page, which `la-studio serve` serves on the
    computer it runs on, and a host's contract, `host.d.ts` (SD-23). `index.js` gives the page's `window.LAStudio`
    without its user interface. The page's zip, `metamodel-studio-<version>.zip`, opens from disk or on any static
    host. A2 tracks the engine's separate package on npm (SD-11).
  - **Installed from an address.** npm installs a tarball from its URL with no registry and no token, which is
    what GitHub Packages could not offer (SD-11). A release's files keep their address; the demo carries the
    latest release's.
  - **The version.** `package.json` holds the next release's, as rdf2docs' `gradle.properties` does, and a release
    builds at its tag's. Any other build is `<version>-dev.g<commit>`, so one file name never names two builds. The
    package is packed from a copy with that version, without the scripts and development dependencies, which are
    for working on the studio, not for using it.
  - **The same bytes.** npm packs reproducibly, and the zip is dated by its commit, so the copies `demo.yml`
    builds equal the files attached to the release.
  - **A link opens a starting point,** `?template=<key>`, so the demo can link to each example, and the Overview
    says where to start until the viewer hides it. A link never replaces a changed project without asking.
  - **`private` stays in `package.json`.** It keeps `npm publish` in a working copy from putting the repository, with
    its scripts and development dependencies, on a registry. The package a build packs leaves it out (SD-24), and
    installing from a tarball ignores it.

- **SD-20 Project format `/4`.** An import may have a `base`, its pin (SD-21); a project may have `forms`, with
  `groups` and `nodes` (SD-22); element types and categories may have `labels`, by language. `core.normalize`
  migrates `/1` to `/3`, which need nothing new. Made with A3 and A4 on 2026-11-26.
- **SD-21 A pin names a base's version three ways (A3, SReq 12.7).** `meta.imports[].base` is `{ metamodelIri,
  version, ontologyVersionIri }`: the base's manifest, its language version (the manifest's `owl:versionInfo`) and
  its ontology's `owl:versionIRI`.
  - **In the documents.** The ontology's `owl:imports` names the versioned ontology in place of the namespace. The
    manifest `dct:requires` a description of the base: `dct:isVersionOf` its manifest, `owl:versionInfo`,
    `dct:source` its versioned ontology, and its namespace and prefix in `vann:` terms. Core has no term for a
    metamodel another one requires (`arch:requiresMetamodel` is a model question's), and the studio writes no
    `arch:` term of its own (principle 1).
  - **Which documents are the base.** For a pinned import, loaded documents count only when one manifest names
    their ontology with `arch:modelConcepts`, and that manifest's version and the ontology's `owl:versionIRI` are
    the pin's. The Studio's own ArchiMate 4.0 has the identity its generator writes (`core.baseIdentity`).
    The Overview pins that identity or the identity of a file or URL import. For a manifest URL the
    importer finds the versioned ontology and taxonomy. On reimport, the extension's own manifest
    identifies its namespace even when all its types extend types declared in the base.
  - **A wrong pin stops the generator,** and stops import of a set whose ontology does not import the pinned
    version in place of the namespace. `core.basePinProblem` says what is wrong, and the checks report it as an
    error.
- **SD-22 Forms are SHACL in the shapes document, at IRIs the studio finds again (A4, SReq 13).** The workspace
  shows them through the kernel's form descriptors (S01), which read `sh:targetClass`, `sh:name` by language,
  `sh:group` and its `sh:order`, `sh:order` and `sh:node`.
  - **The IRIs.** A group is `<base>shapes#FormGroup-<id>`, a form `<base>shapes#<id>-Form`; a field is an
    `sh:property` of its form, with no IRI of its own. Import tells a form from the shapes the generator writes for
    rules and attributes by `-Form`, and reads only forms and groups at these IRIs (`tasks.md`, *Known
    limitations*).
  - **An order is an `xsd:decimal`,** as SHACL's `sh:order` is.
  - **Labels in other languages.** `label` stays the project's language's, the one the page edits; `labels` keeps
    the others, written beside it as language-tagged `skos:prefLabel`.
  - **Editing forms.** The Forms page edits the same project records. Renaming or removing a group or
    nested form updates the fields that reference it.
- **SD-23 A host frames the page and talks to it over one message port (SReq 14).** Decision confirmed on
  2026-12-15, for the workspace's Administration → Metamodel sets: it frames the studio to make an extension of a
  language it serves, or the next revision of one, and publishes the Turtle the studio hands back (platform decision
  PD-21). The contract is `host.d.ts`. Its names, `?host`, `metamodel-studio:open`, the messages and the problem
  kinds, were confirmed on 2026-12-15.
  - **Why the page, framed.** The host gets every page, check and preview the studio has, and they stay one program:
    nothing is built twice or kept in step. The engine package (SD-11) stays for what runs without a page.
  - **One message, then a port.** `index.html?host` waits for `metamodel-studio:open`, protocol 1, from the window
    that frames it, on the page's own origin, with one `MessagePort`. It ignores any other message, and stops
    listening once it has taken one. The rest goes over the port: `ready` or `refused`; `state` after each change;
    `files` or `blocked` when the host sends `collect`. The host serves the studio's files on its own origin, so the
    page keeps a strict content security policy, and `frame-ancestors 'self'` lets only the host's pages frame it.
  - **Nothing kept, nothing fetched.** In a host's page the studio reads and writes no browser storage, loads no
    starting point or base of its own, and offers no file to open, save or download. The host's documents are the
    only input and the port the only output (SReq 14.4).
  - **The platform's rules, said while editing.** A new extension is at `<address><extension>/<language version>/`.
    The extension, the language version and a document's version follow the platform's patterns
    (`docs/hosted-foundation.md` in the platform). A revision keeps its address, metamodel and language version. It
    keeps every term its documents define, as the same kind (`importer.setTerms`, as the platform's `SetTerms`), and
    changed documents take a new version. Each rule broken is a problem of its own kind, which the host words itself,
    and a version problem carries the version to use. The platform checks the files again when it takes them; the
    studio knows only the revision the host gave it.
  - **A revision opens only when nothing is lost.** `importer.roundTrip` imports a revision's documents, generates
    them again and compares the two with `importer.compareDocuments`: every statement, blank nodes named by what they
    say, lists in their order. A set the project model cannot hold whole is refused, with the statements it would drop
    and add, so a revision edited here never loses what its author wrote unseen. The published ArchiMate 4.0 is such
    a set today (`tasks.md`, *Known limitations*). A draft the studio handed back opens in the revision's place on
    the same terms.
  - **The first revision of a set the studio wrote changes its order.** Import lists types, relationships,
    attributes and viewpoints by IRI, so the first round trip of a set written in its author's order gives the same
    statements in another order. When that is the only change, the studio says so, and the documents take a new
    version like any other change. After one pass the bytes stay the same.
  - **Two importer fixes the round trip needed.** At a platform address the base IRI ends in the language version,
    so the file slug is read from the ontology's file name, `<slug>-onto.ttl`. And the documents a set ships are read
    from its own manifest, so a set without a taxonomy, rules, viewpoints or a notation imports without them.
- **SD-24 The package is `@linked.archi/metamodel-studio`, for public npm (SReq 10.5, 14.7).** Decision confirmed on
  2026-12-15, with the host mode: a host's TypeScript takes `host.d.ts` from the package it installs, in the scope of
  the kernel and the engine, `@linked.archi/metamodel-engine`.
  - **The files keep their addresses.** npm packs the package as `linked.archi-metamodel-studio-<version>.tgz`.
    Releases up to 0.2.0 attached `linked-archi-metamodel-studio-<version>.tgz`, at addresses that stay as they are.
    `npm run build` clears both names from `dist/`.
  - **One file for both.** The package a release attaches has no `private` and has a `publishConfig` for the public
    registry with public access, so the tarball installed from a release's address is the one on npm.
  - **Staged on npm by the release workflow.** Decision confirmed on 2026-12-16, as the kernel is published (its
    `RELEASING.md`): `release.yml`'s job `npm` stages the file the release attaches, by trusted publishing with
    provenance, in the environment `npm`. No workflow holds an npm token: npm takes the run's OIDC token, and the
    trusted publisher may only stage. The reviewer of the environment approves the run, then a maintainer the staged
    version on npm, with two-factor authentication, so neither a changed workflow nor a GitHub account alone
    publishes a version. A version with a label goes under the dist-tag `next`.
  - **0.3.0 by hand.** 0.3.0 was staged by hand on 2026-12-16, from the release's file, and approved on npm: the
    same bytes, without provenance, since its tag's workflow had no job `npm`. `0.0.0-stage` is npm's own
    placeholder, made when a package's first version is staged. Decision confirmed on 2026-12-16: 0.3.1, with no
    other change, is the first release through the workflow.
  - **0.3.0 is the first release under the new name.** Decision confirmed on 2026-12-15: it adds the host mode
    and renames the package.
- **SD-25 A relationship type's rules stay within those above it, the project's or a base's (SReq 8.1, 12.8).**
  Decision confirmed on 2026-12-17, after an agent's draft of an ArchiMate 4.0 extension showed that nothing
  compared a relationship's rules with those of `am4:Composition`, its parent.
  - **The rules above.** The nearest type above it that has rules: its parent, or, when the parent has none, the
    parent's parent, through the project and into a base. ArchiMate 4.0's Composition has none of its own: its
    published shapes give it Aggregation's, as they give the accesses Access's and DirectedAssociation
    Association's. A type's shape applies to every subtype, the project's included, when the data is checked with
    it and the ontologies. So a type with no rules of its own is held to those above it: the checks leave it out of
    *Not constrained by any rule*, and the shapes document says so (SReq 3.4). Only the nearest is compared: one
    that goes beyond its own is warned of itself, and fixing that brings out a subtype's pairs.
  - **Within.** A pair is within those rules when one of theirs covers both its ends: each end is that pair's type
    or a subtype of it, as `sh:class` reads them, and `arch:ModelConcept` covers every type, as ArchiMate 4.0's
    junctions are paired with anything. A base writes its pairs in its own names (`Node|Node`), so the check reads
    both sides as IRIs. The studio knows core's types (`arch:Stakeholder` under `arch:Element`, the core
    relationships under `arch:QualifiedRelationship`), the project's, each base's, and those of the languages a
    base extends in turn that the studio carries: cloudplatform's types stand on ArchiMate 4.0's in a project that
    extends cloudplatform alone. An outside type the project declares with parents is known by them. A pair is not
    counted when a supertype of a language the studio does not have might make it within; under ArchiMate 4.0,
    whose junction pairs name `arch:ModelConcept`, such a pair is never counted. A type of a language it knows that
    is not defined, a misspelt `am4:DataObjct`, is reported apart, and the pair is counted. Before, the check
    compared a parent in the project only, name by name, and warned of a subtype's pair its parent's shape takes.
  - **A base the studio carries.** ArchiMate 4.0's rules come with the studio's templates. A base loaded in the
    browser, or a host's, keeps no rules (SD-18), so the page compares nothing with it there, while `la-studio lint`
    does.
  - **A warning that names one pair.** The documents are right either way, and a base's shape applies only where
    its shapes are loaded. One finding for each relationship type: how many pairs are outside, one of them, and
    whose rules they are, by the types' names.

## Open questions

| Question | Where it is decided |
|---|---|
| Published engine archive qualification | A2 and SD-11. Confirm publisher access and approve the public npm archive. |
| Staging the engine's package, `@linked.archi/metamodel-engine`, from a workflow as the studio's is | SD-11: by hand today. Its version is its own (`packages/engine/package.json`), so it needs a tag of its own |
| Editing revisions of sets the project model cannot hold whole, such as the published ArchiMate 4.0 | *Known limitations*; until then the studio refuses them (SD-23) |
| Previewing an imported own shape from its path templates (now: its fallback) | A2 |
| What import drops from published sets: icons, alternative styles, rendering modes, presentation contexts, element and principle shapes, relationship tables, a relationship's super-property in core, forms at other IRIs | A2–A4, as the workspace needs them |
| Classifying the project's types in a base's categories, so that la-gram's palette puts them in the base's sections | A3, with the pinned base |
| Carrying more bases: ArchiMate 3.2's documents are in the kernel's assets; BPMN, C4, Backstage and LeanIX are not | As extensions of them are made; until then their documents are loaded in the browser |
| A cylinder among core-vis's shapes | linked-archi-meta; nothing here waits for it |
