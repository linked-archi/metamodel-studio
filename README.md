# Linked.Archi Metamodel Studio

A browser tool for designing a **complete Linked.Archi metamodel**: the full set of
semantic assets that make up a modeling language, matching how ArchiMate 4.0, BPMN, C4,
Backstage and LeanIX are published on meta.linked.archi. You fill in forms, a
relationship matrix and checklists. The studio writes the OWL, SHACL and SKOS, the
notation in core-vis terms, and the `arch:Metamodel` manifest that ties them together.

**Demo: <https://linked-archi.github.io/metamodel-studio/>**, with the Cloud Platform example
open. Your work stays in your browser (localStorage) until you save or export it. Nothing is
uploaded. Each [release](https://github.com/linked-archi/metamodel-studio/releases) carries the
studio as an npm package and as a zip (*Installing*).

The source, its issues and pull requests are on GitHub:
<https://github.com/linked-archi/metamodel-studio>.

It needs no build step, no server and no dependencies, so it also runs offline. Open
`index.html` in a browser:

```bash
xdg-open index.html      # or: open index.html on macOS, or double-click it
npm run serve            # or serve the folder from any static host
```

The same code runs from the command line for CI and scripting (Node 18 or newer, no
packages to install):

```bash
node scripts/cli.js template cloudplatform -o cloudplatform.studio.json
node scripts/cli.js generate cloudplatform.studio.json -o out/
node scripts/cli.js lint cloudplatform.studio.json
node scripts/cli.js import onto.ttl shapes.ttl viewpoints.ttl -o project.studio.json
```

Installed from a release, the command is `la-studio` (*Installing*).

An agent can start a project for you to fine-tune here: the skill of
[linked-archi-metamodelling](https://github.com/linked-archi/linked-archi-metamodelling) drafts it, then checks
and generates it with `la-studio`.

## What a Linked.Archi metamodel is

A metamodel is the definition of a modeling language. In Linked.Archi it is not a single
file. It is a **manifest**: an instance of `arch:Metamodel` (core ontology,
`https://meta.linked.archi/core#`) whose properties point at the documents that make up
the language. The studio generates one document per manifest property:

| Manifest property | Document | What it holds |
|---|---|---|
| `arch:modelConcepts` | `<slug>-onto.ttl`: `owl:Ontology` at `<base>onto#` | Element types (`owl:Class` ⊑ `arch:Element`, abstract ones marked `arch:isAbstractClass true`). Relationship types as three terms each: a `QualifiedRelationship` subclass carrying `skos:notation` (the letter of the specification's tables), its direct predicate (`arch:unqualifiedForm`) with `arch:domainIncludes`/`arch:rangeIncludes` guidance, and a `qualified<Rel>` predicate. Attributes (`owl:DatatypeProperty`). |
| `arch:formalRules` | `<slug>-shapes.ttl`: `<base>shapes#` | SHACL. Per relationship, a `sh:NodeShape` targeting the relationship class with an `sh:or` of `(source, target)` `sh:and` pairs; per source element, a shape over its direct predicates; per attribute, datatype, cardinality and `sh:in`. This is the layout of the published ArchiMate shapes. |
| `arch:conceptClassification` | `<slug>-tax.ttl`: a plain `skos:ConceptScheme` at `<base>tax#` | Categories (`skos:narrower` down to the classes), each linked to the element type it stands for (`rdfs:seeAlso`); a category's own order of its groups or types, as an ISO 25964 thesaurus array under it (`<Category>Order`, `iso-thes:superOrdinate`); and the collections below. |
| `arch:relationshipProposalOrder` | in `<slug>-tax.ttl` | Each order in which a modelling tool proposes relationship types when two elements are connected: the general one, and any that name the source or target types they apply to (`arch:domainIncludes`, `arch:rangeIncludes`). |
| `arch:paletteGrouping`, `arch:diagramGroupOrder` | in `<slug>-tax.ttl` | The dimensions a palette groups element types by, the main one first, and the groups a diagram keeps in bands, the top band first: each a `skos:OrderedCollection` of categories. |
| `arch:architectureViewpoints`, `arch:viewpointLibrary` | `<slug>-viewpoints.ttl`: `<base>viewpoints#` | `arch:Viewpoint` individuals (`arch:includesConcept`, `arch:targetsStakeholder`, `arch:viewpointFramesConcern`, `arch:viewpointHasPurpose`, `arch:viewType`), the stakeholders, concerns and purposes they use, and the `ViewpointCatalog` concept scheme. |
| `arch:notationSet` | `<slug>-notation.ttl`: `<base>notation#` | An `arch-vis:NotationSet` with an `arch-vis:VisualNotation` per concept. Its `arch-vis:Style` carries the shape type (`arch-vis:Rectangle`, `arch-vis:RoundedRectangle`, …) and colours of an element type, and the line style and both line ends (`arch-vis:sourceDecor`, `arch-vis:targetDecor`) of a relationship type. Figures core-vis does not define, such as a cylinder, are declared as own `arch-vis:ShapeType`s with a core fallback and path templates. |
| *(entry point)* | `<slug>-metamodel.ttl`: `<base>metamodel#<Name>` | The `arch:Metamodel` itself: `owl:versionInfo` (the *language* version), `arch:basedOnFramework`, `arch:metamodelIdentifiesStakeholder`/`…Consideration`, and the properties above. |

Every document carries the header the published ones do: `dct:title`, `dct:description`,
`dct:creator`, `dct:created`/`dct:modified`, `bibo:status`, `owl:versionInfo`, and the
`vann:` preferred namespace and prefix. The ontologies also carry `owl:imports` and
`owl:versionIRI` (`<base>onto/<version>#`); the taxonomy, a concept scheme, does not.
Following the published layout, the prefixes are `<p>`, `<p>sh`, `<p>tax`, `<p>vp`,
`<p>not` and `<p>mm`. For ArchiMate 4.0 these are `am4:`, `am4sh:`, `am4tax:` and so on.

Every core and core-vis term the studio writes is declared in the published core
(0.7.0) and core-vis ontologies; a test checks it against `fixtures/core/`. Sources for
this structure: those ontologies, the published ArchiMate 4.0 documents (`fixtures/`),
the published Backstage, C4 and LeanIX manifests and shapes, and the manifest reader of
`la-profile derive` in [linked-archi-apm](https://github.com/linked-archi/linked-archi-apm).

## The sections

- **Overview**: identity, IRIs, versions, which assets to ship, the manifest's
  stakeholders and considerations, and other languages you extend (for example,
  `cp:Microservice` ⊑ `am4:ApplicationComponent`). For each, it says whether the studio shows
  that language: ArchiMate 4.0 is built in, and another is shown once you load its documents,
  which stay in that browser.
- **Elements**: the type hierarchy as a tree. A type with two parents appears under both,
  and choosing it highlights its other place. When your metamodel extends or tailors another,
  such as ArchiMate 4.0, that language's types are in the tree too, read only, with yours under
  the ones they specialize; drop one of your types on one of theirs to specialize it, or open
  theirs to make a subtype. Abstract and concrete types, labels, definitions, taxonomy categories
  and default notation. Each type's page opens with its **relations**: a diagram of its parents,
  subtypes and categories, its paths to the root, the categories it has in the language it
  extends, the rules it is the source or target of, the attributes, guidance and proposal orders
  that name it or an ancestor, and the viewpoints that include it.
- **Relationships**: the types as a tree of what each is a kind of, those of a language you
  extend among them. Class, direct predicate, notation letter, specialization (a subtype that
  keeps its parent's predicate, such as `ReadAccess` → `accesses`, declares no predicate of its
  own), domain/range guidance, and the line: its style, both ends and colour. Each page shows
  the type's relations too.
- **Attributes**: datatype, applies-to, allowed values, required or repeatable.
- **Relationship rules**: a source × target matrix. Look at one relationship to toggle
  cells, rows or columns. Look at all of them to see the letters (as in the ArchiMate
  relationship tables) and pick from a popover. *Seed from domain/range* expands the
  guidance to concrete types as a starting point. A relationship with no rules of its own
  is held to those of the relationships above it, if any.
- **Taxonomy**: the category tree with each category's members in it, a list of the types in
  no category yet, and a **grid** that crosses two dimensions, such as ArchiMate's domains and
  aspects, with each element type in its cell. A category names the element type it stands
  for, as the published taxonomies do with `rdfs:seeAlso`, and the page compares that type's
  subtypes with the category's members, with a fix for each difference. Where no type is named,
  the studio works one out from the members alone. Changing one side of such a pair offers the
  same change on the other. The taxonomy of a language you extend is shown beside yours, read
  only, with your types in the categories of the types they specialize. The order of a
  category's groups and types, the palette grouping
  and the diagram bands are written for la-gram's palette, and so are the relationship
  proposal orders, general and scoped.
- **Viewpoints**: the catalog as a tree of categories and viewpoints; stakeholders, concerns,
  purposes, view types, and the admitted concepts picked by taxonomy group.
- **Notation**: the palette rendered from the notation set, and the own shapes.
- **Generated files**: every document, live, with syntax highlighting, plus download as
  a `.zip`.
- **Checks**: undefined references, duplicate ids, invalid names, cycles, child
  relationships allowing more than the relationships above them (ArchiMate 4.0's too, in
  an extension of it, except in a host's page, whose base comes without its rules),
  unknown shapes, line styles and line ends, own shapes without an
  outline, proposal orders naming what is not a relationship type, missing definitions
  and more. Each finding links to the item.

Work is saved in the browser as you go (localStorage, per browser). Use **Save project**
for the `.studio.json` file, which is the editable source to keep in version control,
and **Undo** (Ctrl+Z) for mistakes. Project files saved by earlier versions open and are
brought up to date. Which rows are folded, and the taxonomy's view, are kept per browser too;
they are not part of the project.

## Moving things around

Every hierarchy is a tree: element types, relationship types, taxonomy categories and the
viewpoint catalog. Drag a row and it says where it would land and what a drop would do, or
why it cannot: nothing goes under itself or one of its own subtypes. Everything a drag does
can also be done from the row's ⋯ menu (or a right-click) and from the keyboard.

| To | Drag | Keyboard and menu |
|---|---|---|
| Move a type under another parent | drop it on the new parent | Alt+Right puts it under the row above, Alt+Left under its parent's parent; *Move under…* |
| Give a type a second parent | hold Alt while dropping | *Add a parent…* |
| Take a type out of a parent | drop it on *Element* at the top | *Stop specializing …* |
| Classify a type | drop it on a category, from the tree or from *Types to classify* | *Classify in…*; Enter on a type in *Types to classify* |
| Move a type to another category | drop its row on the category; Alt keeps it in both | *Move to…*, *Also classify in…* |
| Order a category's groups or types | drop above or below a row | Alt+Up, Alt+Down; *Move up*, *Move down* |
| Order a proposal order, the palette grouping or the diagram bands | drag a line | Alt+Up, Alt+Down, or the ↑ ↓ buttons |
| Move a type to another cell of the grid | drag it; Alt keeps it in its own cell too | the tree, or the type's page |
| Specialize a type of the language you extend | drop your type on it | *Move under…*, *Add a parent…*; *New subtype of it* on its row or page |

The arrow keys move between rows, Right and Left unfold and fold them, Enter opens a row,
Space chooses it together with others (as Ctrl-click and Shift-click do), and Shift+F10 opens
its menu. A drag of a row chosen with others moves all of them. Escape stops a drag.

## Starting points

- **Blank**.
- **Cloud Platform**: a small metamodel that extends ArchiMate 4.0, with complete rules,
  attributes, taxonomy, proposal orders and viewpoints, and a database drawn as an own
  cylinder. It is the quickest way to see every section filled in.
- **ArchiMate 4.0**: the published ArchiMate 4.0 documents in `fixtures/`: 61 element
  types (17 abstract), 15 relationship types, 5,932 relationship rules, 10 proposal
  orders, the 25 Appendix C viewpoints, and the notation with its 6 own shapes.
- **Import Turtle…**: any published Linked.Archi documents, by file or URL, RDF 1.2
  included. URLs work only if the server allows cross-origin requests; otherwise download
  the files and choose them. Element types are found through `rdfs:subClassOf arch:Element`
  (or any `owl:Class` in the language namespace), relationships through
  `arch:QualifiedRelationship`, rules from the relationship shapes, proposal orders from
  the manifest. Documents written by earlier versions of the studio import too.

A link opens a starting point: add `?template=cloudplatform`, `?template=archimate4` or
`?template=blank` to the page's address, as in
<https://linked-archi.github.io/metamodel-studio/?template=archimate4>. Over a project you have
changed, the studio asks first, and Undo brings yours back.

Generating, importing and generating again is lossless. The tests check that all six
documents come back isomorphic. Importing a published set keeps what the studio's project
model holds, the order of its groups and types, its palette grouping and its diagram group
order included: importing ArchiMate 4.0 and generating it again gives la-gram the same
palette, and keeps the type each category stands for. It leaves out, for now, icons,
alternative styles, rendering modes, presentation contexts, element and principle shapes,
relationship tables and the source attribution on classes and categories.

## Using the result in la-gram

la-gram loads a published set by its metamodel IRI, for example
`https://meta.example.org/cloudplatform/metamodel#CloudPlatform`. Before the set is
published, upload the folder that holds its documents: the folder `la-studio generate`
wrote, or the folder inside the `.zip` that *Export asset set* downloads, once unzipped.
In la-gram, choose *Metamodels › Upload metamodel or asset files…*, then
*Choose folder…*, and choose that folder. la-gram reads every document in the folder
before it loads any, so their order does not matter. It keeps the upload in your
browser, and the *Metamodels* menu lists the metamodel under *Uploaded*
([la-gram's guide](https://app.linked.archi/la-gram/docs/guide/metamodels/#upload)).

The kernel checks (`npm run test:kernel`) load every generated set the way la-gram does,
through `@linked.archi/kernel`, and compare what it reads with the project: the shapes,
lines and line ends, the proposal orders, the permitted pairs, and that nothing is
reported incomplete.

## Versioned extensions and forms

In **Overview** under **Extending other languages**, add a base and choose **Pin version**. The Studio
has the ArchiMate 4.0 base. For another base, load its published manifest URL or select its ontology
and manifest documents. The Studio reads the ontology and taxonomy from the manifest. The pin is
stored under `meta.imports` in the editable `.studio.json` project. This is the ArchiMate 4.0 entry.

```json
{
  "prefix": "am4",
  "namespace": "https://meta.linked.archi/archimate4/onto#",
  "base": {
    "metamodelIri": "https://meta.linked.archi/archimate4/metamodel#ArchiMate4",
    "version": "4.0",
    "ontologyVersionIri": "https://meta.linked.archi/archimate4/onto/4.0#"
  }
}
```

Use references such as `am4:ApplicationComponent` as the parents of your own types. The export contains
the new definitions, a versioned `owl:imports` in the ontology, and the base identity in the extension's
manifest. When opening the RDF model in la-gram or the workspace, declare both the base and the extension
with `arch:modelConformsToMetamodel` so the tools load both sets of shapes, taxonomy and notation.

Use **Forms** to add a property group and a form shape. Select target classes, then set the property's
RDF path, label, group, order, value type and cardinality. A nested form has no target class and can be
selected on a field. The generator writes standard SHACL. The Studio keeps imported labels in their
original languages. Additional labels can also be added in the editable project JSON.

A field's `path` can be a property of another vocabulary, written as its full IRI: a field
`https://schema.org/about` in a form for `Microservice` makes la-gram offer *About* for every microservice when a
property is added, under *For Microservice*, and require it when `minCount` is 1 or more. This is how a metamodel
says which outside properties its types take.

## Using the result with linked-archi-apm

The [linked-archi-apm](https://github.com/linked-archi/linked-archi-apm) skills read the
generated set directly: `la-profile derive` reads the manifest, and `la-validate` runs the
shapes. From a linked-archi-apm checkout:

```bash
python3 bin/la-kg profile derive cloudplatform --metamodel out/cloudplatform-metamodel.ttl --notation cp -o profiles/cloudplatform.yaml
python3 bin/la-kg validate run --data model.trig --shapes out/cloudplatform-shapes.ttl
```

## In a host's page

A web application can frame the studio so that its users make an extension of a language it serves, or the next
revision of one, and take the Turtle the studio generates. The Linked.Archi workspace is to use it in
*Administration → Metamodel sets*.

1. Serve the studio's files, the npm package's or the zip's, on the application's own origin, and frame
   `index.html?host`.
2. When the frame has loaded, post it one `metamodel-studio:open` message, to its origin, with one port of a
   `MessageChannel`. Everything after it goes over the port.
3. Post `{type: 'collect'}` on the port for the files: the studio answers `files`, the generated Turtle documents,
   or `blocked`, with what stops them.

```ts
import type { StudioHostOpen, StudioHostReply } from '@linked.archi/metamodel-studio/host';

const channel = new MessageChannel();
channel.port1.onmessage = (event: MessageEvent<StudioHostReply>) => {
  // ready or refused, then state after each change, then files or blocked when asked
};
const open: StudioHostOpen = {
  type: 'metamodel-studio:open',
  protocol: 1,
  address: 'https://example.org/meta/team/main/',
  base: [], // the base's manifest, ontology and taxonomy, as {name, text}
};
frame.contentWindow!.postMessage(open, location.origin, [channel.port2]);
```

Without `revision`, the studio opens a new extension, pinned to the base, at
`<address><extension>/<language version>/`. With one, it opens the revision's documents when importing them and
generating them again states exactly what they do, and otherwise says how many statements that would drop and add.
The comparison leaves out the descriptions that the studio writes in its own words: those of the viewpoint catalog,
of the metamodel and of every document but the ontology. A later release may word them differently, so a revision
that an earlier release wrote still opens, and its next revision takes the current wording.
After each change it sends `state`: whether the project changed, and what stops the files, each with a `kind` the
application can put in its own words, such as a revision's documents unchanged, changed under the version it
published (with the next version to use), or no longer defining a type it had. `host.d.ts` in the package has every
message.

In a host's page the studio keeps nothing in the browser, loads nothing over the network and has no file menu. It
needs no inline script or style; its checks run it under
`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'`.

## Installing

Each [release](https://github.com/linked-archi/metamodel-studio/releases) carries two files, and the
demo's [packages page](https://linked-archi.github.io/metamodel-studio/packages/) has the latest
release's:

- **The npm package**, `linked.archi-metamodel-studio-<version>.tgz` (`linked-archi-metamodel-studio-<version>.tgz`
  up to 0.2.0): the `la-studio` command, the engine for Node, the page, which `la-studio serve` serves on your
  computer, and the messages for a page that frames it (*In a host's page*). It needs Node 18 or newer and has no
  dependencies.
- **The page as a zip**, `metamodel-studio-<version>.zip`: unzip it and open `index.html`, or put the
  folder on any static host.

From 0.3.0 the npm package is on npm as `@linked.archi/metamodel-studio`, the same file as the release's
(*The studio's package on npm*). npm also installs it from the release's address, with no registry and no token:
`npm install --global https://github.com/linked-archi/metamodel-studio/releases/download/v0.3.3/linked.archi-metamodel-studio-0.3.3.tgz`.

```bash
npm install --global @linked.archi/metamodel-studio@0.3.3
la-studio template cloudplatform -o cloudplatform.studio.json
la-studio generate cloudplatform.studio.json -o out/
la-studio serve                          # the page, at http://127.0.0.1:8000/
```

In a project, `npm install @linked.archi/metamodel-studio@0.3.3` gives the engine, as the page has it in
`window.LAStudio`:

```js
const fs = require("fs");
const { core, generator, lint } = require("@linked.archi/metamodel-studio");

const project = core.normalize(JSON.parse(fs.readFileSync("cloudplatform.studio.json", "utf8")));
for (const f of generator.generate(project)) fs.writeFileSync(f.name, f.content);
console.log(lint.lint(project));
```

Up to 0.2.0 the package was `linked-archi-metamodel-studio`. Its calls may still change: the engine becomes a
package of its own.

## Layout

| Path | |
|---|---|
| `index.html`, `styles.css`, `favicon.svg`, `js/app.js` | The user interface |
| `index.js` | The engine for Node: what the page has as `window.LAStudio`, without the user interface |
| `host.d.ts` | The messages between the page and a page that frames it (*In a host's page*) |
| `js/tree.js` | Its trees, ordered lists, menus and drag and drop |
| `js/core.js` | Project model: defaults, namespaces, scoped ids, rename and delete, the notation vocabulary, and the moves, orders and relations the trees use |
| `js/generator.js` | Project → Turtle documents |
| `js/importer.js` | Turtle documents → project (uses N3.js) |
| `js/lint.js` | Checks |
| `js/zip.js` | `.zip` export |
| `templates/templates.js` | Starting points, written by `scripts/build-templates.js` |
| `scripts/cli.js` | Command line, `la-studio` |
| `scripts/page.js` | The page's files, and the server `la-studio serve` runs |
| `scripts/build.js` | The demo site and both packages, into `dist/` |
| `scripts/sync-fixtures.mjs` | Refreshes `fixtures/` from the kernel's copies of the published documents |
| `fixtures/` | Published documents, byte for byte: core, core-vis and ArchiMate 4.0 (`fixtures/README.md`) |
| `tests/` | `studio.test.js` (Node), `package.test.js` (the packages built, installed and run), `test_metamodel_studio.py` (Python), `kernel/` (through `@linked.archi/kernel`), `ui/` (the page in a browser) |
| `vendor/n3.min.js` | [N3.js](https://github.com/rdfjs/N3.js) 2.13.12, its browser bundle, MIT (`vendor/N3-LICENSE.md`) |
| `.github/workflows/` | CI, releases and the demo (*Releases and the demo*) |
| `AGENTS.md` | Principles, code conventions and the checklist for finishing a change, for people and coding agents |

## Development

```bash
npm test                                         # Node checks, and the packages built, installed and run; no dependencies
pip install -r requirements-dev.txt
python3 -m unittest discover -s tests            # independent RDF and SHACL checks
npm install                                      # development dependencies: Vitest, the kernel and Playwright
npm run test:kernel                              # what la-gram and the workspace read from the output
npm run test:ui                                  # drags, menus and keys, in Chrome or Playwright's Chromium
npm run fixtures                                 # refresh fixtures/ from the kernel (-- --check compares)
npm run templates                                # after changing the importer, generator or fixtures
npm run build                                    # the demo site and both packages, into dist/
npm run build:engine                             # the standalone TypeScript engine archive, into dist/
npm run serve                                    # the page, at http://127.0.0.1:8000/
```

A test fails when the committed templates are stale. The kernel checks need Node 22 and
`@linked.archi/kernel`, which `npm install` takes from npm at the version `package.json`
names; `fixtures/` are that release's copies. The page's checks need Playwright and a
browser, so they run locally, and skip without them.

CI runs `npm test`, the Python tests, the command line, the build and the kernel checks on
every push to `main` and every pull request (*Releases and the demo*).

The `@linked.archi/metamodel-engine` package on npm provides typed `core`, `generator`, `importer`
and `lint` exports over the same engine the standalone Studio uses. Install it with
`npm install @linked.archi/metamodel-engine@0.1.1`, or an archive `npm run build:engine` packs with
`npm install ./dist/linked.archi-metamodel-engine-0.1.1.tgz`. The package resolves N3 from its pinned
dependency. Set `LA_STUDIO_ENGINE` to its installed `index.cjs` to run the Studio kernel suite on it.

Version 0.1.1 of the package is the engine of Studio 0.3.3, and version 0.1.0 is the engine of Studio
0.2.0. Version 0.1.0 writes the same documents as Studio 0.2.0 to 0.3.1, and version 0.1.1 writes the
same documents as Studio 0.3.2 and 0.3.3.

An application that writes a revision with the engine and then opens it in the studio's page (*In a
host's page*) needs the engine version that writes the same documents as the page's release. Install
that version with `npm install --save-exact`, so that a later version does not replace it. With another
engine version, some of the descriptions that the studio writes in its own words can differ. A page of
Studio 0.3.3 then asks for a new document version, even when nothing else has changed. A page of Studio
0.3.0 to 0.3.2 refuses to open the revision. The page also writes a project's parts in the order that
import gives them, which can differ from the order in which they were made. To store a revision that the
page opens as unchanged, store the documents that `importer.roundTrip(documents).files` returns.

### Publish the shared engine

The engine release version is in `packages/engine/package.json`. From the reviewed source, use
the Studio lockfile and prepare the public archive.

```sh
npm ci
npm run build:engine -- --public-npm dist/npm
shasum -a 256 dist/npm/linked.archi-metamodel-engine-0.1.1.tgz
```

Install the archive in a clean consumer and run the Studio kernel checks with `LA_STUDIO_ENGINE`
pointing to its installed `index.cjs`. Record the source revision and digest. After approval,
publish the exact archive with an account that can publish in `@linked.archi`; npm asks for the
second factor. npm keeps the path of the published file in the version's public metadata, so publish
a copy from a folder whose path names nothing personal.

```sh
npm login --scope=@linked.archi --registry=https://registry.npmjs.org/
npm whoami --registry=https://registry.npmjs.org/
mkdir -p /tmp/metamodel-engine/registry
cp dist/npm/linked.archi-metamodel-engine-0.1.1.tgz /tmp/metamodel-engine/
cd /tmp/metamodel-engine
npm publish ./linked.archi-metamodel-engine-0.1.1.tgz --ignore-scripts --access public \
  --registry=https://registry.npmjs.org/
```

Then download that version from npm, check that it is the same file, and repeat the kernel checks
on a clean install from the registry. The engine is the eighth package in the Phase C release order.

```sh
npm pack @linked.archi/metamodel-engine@0.1.1 --ignore-scripts --pack-destination registry \
  --registry=https://registry.npmjs.org/
cmp linked.archi-metamodel-engine-0.1.1.tgz registry/linked.archi-metamodel-engine-0.1.1.tgz
```

### The studio's package on npm

`release.yml` publishes `@linked.archi/metamodel-studio` to npm, as the kernel's workflow publishes the kernel.
The npm package a release attaches is the one for npm: it has no `private`, and its `publishConfig` names the
public registry, with public access. After the GitHub release, the job `npm` stages that file on npm by trusted
publishing, with provenance: npm takes the run's OIDC token for this repository, this workflow and the environment
`npm`, and no workflow holds an npm token. The trusted publisher may only stage, so two approvals publish a
version: the reviewer of the environment `npm` approves the run, then a maintainer the staged version on npm, with
two-factor authentication. A version with a label, such as `0.4.0-rc.1`, goes under the dist-tag `next`.

Once, before the first release through the workflow:

1. On GitHub, in the repository's *Settings*, by a maintainer: *Environments*, `npm`, with a required reviewer and
   the deployment tag pattern `v*` only; with one maintainer, clear *Prevent self-review*. And *Rules ›
   Rulesets*, `release tags`: the tags `v*`, which only maintainers may create, move or delete.
2. On npm, the package's *Settings › Trusted publishing*: GitHub Actions, the organization `linked-archi`, the
   repository `metamodel-studio`, the workflow `release.yml` and the environment `npm`. Under *Allowed actions*,
   leave *Allow npm publish* and *Allow npm dist-tag* unchecked: `npm stage publish` is all the workflow runs. Or
   `npm trust github @linked.archi/metamodel-studio --file release.yml --repo linked-archi/metamodel-studio --env npm
   --allow-stage-publish`. A configuration no release has used expires 48 hours after it is made: add it just
   before the release, or delete it and add it again.

Each release, once its tag is pushed (*Releases and the demo*):

1. **The run's approval.** In *Actions*, the run waits at `npm` for the environment's reviewer: *Review
   deployments*, then approve. The `release` job's summary gives the npm package's SHA-256 and integrity.
2. **npm's approval**, with two-factor authentication: the package's *Staged Packages* tab on npmjs.com,
   *Approve*; or `npm stage list @linked.archi/metamodel-studio` for its id, then `npm stage approve <stage-id>`.
   Until then `npm install @linked.archi/metamodel-studio@<version>` finds nothing.
3. **Checked:** `npm view @linked.archi/metamodel-studio@<version> dist.integrity` says the integrity of the run's
   summary, and the version's page on npmjs.com shows its provenance.

`0.3.0` was staged by hand on 2026-12-16, from the release's file, and approved on npm: the same bytes, without
provenance, since its tag's workflow had no `npm` job. `0.0.0-stage` is npm's own placeholder, made when a
package's first version is staged. `0.3.1` is the first release through the workflow.

## Releases and the demo

Three GitHub Actions workflows, in `.github/workflows/`:

| Workflow | Runs on | Does |
|---|---|---|
| `ci.yml` | every push to `main`, every pull request | the Node and Python checks, the command line, the build, and the kernel checks |
| `release.yml` | a tag `v<major>.<minor>.<patch>` | the standalone Studio's npm tarball and zip at the tag's version, attached to a GitHub release with generated notes, followed by the demo, and the same npm tarball staged on npm (*The studio's package on npm*) |
| `demo.yml` | each release, and by hand | the page on GitHub Pages, with the release's two files under `packages/`; by hand, a development build of the branch chosen |

`package.json`'s `version` is the next release's. To release, tag and push the tag, then set
`version` to the one after it:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

Once, before the first release: *Settings › Pages › Source: GitHub Actions*; and, since a release
deploys the demo from its tag, *Settings › Environments › github-pages › Deployment branches and
tags*, a tag rule `v*`.

`npm run build` makes the same files locally, into `dist/`: a development build,
`<version>-dev.g<commit>`, unless `-- --version <version>` gives one. Building a version again gives
the same bytes, so the demo's copies equal the files on the release.

## Licence

Apache-2.0. See `NOTICE` for the vendored N3.js (MIT) and the fixtures (the licences they
state, mostly CC-BY-4.0).
