# What an agent's round trip asks of the studio

## Goal

The [linked-archi-metamodelling](https://github.com/linked-archi/linked-archi-metamodelling) package (0.1.2,
2026-12-17) has an agent draft a metamodel as a studio project, and hand it to a person, who fine-tunes it in the
studio's page. The agent then takes the person's saved file back, and has `la-studio` generate the asset set.

The round trip was first run on 2026-12-17. An agent worked from an invented brief, and the person's part was
played through `core.js`, as the page's actions call it. Two more runs followed the same day, from other invented
briefs: a language that extends nothing, and an extension of ArchiMate 4.0, each through two hand-overs. The runs
found what the studio could do better for this use. Each item is to decide, then to specify (SReq, SD) and build
as usual; *Status* says which are done.

## Found

### The checks (`lint.js`)

- [x] **Rules against a parent from an extended language.** `lint` compared a relationship's rules with its
  parent's only when the parent was in the same project ("Child rules should stay inside the parent's"). With a
  parent from a base, such as `am4:Composition`, nothing compared them.
  - Yet `opts.bases` holds the base's project with its rules. The `archimate4` template has 5,932 pairs over 10
    relationship types; Composition, DirectedAssociation and the three accesses take theirs from their parents.
  - The same comparison through the base would warn of a pair the parent does not allow. The person would see the
    finding in the Checks tab, and the agent through `la-studio lint`.
  - Decision confirmed on 2026-12-17, with the question of the specification's terms that was open here: the check
    is built, as a warning that names one pair by its types' names (SReq 12.8, SD-25; *Rules within those above* in
    `specs/studio/tasks.md`). It counts subtypes now, for a parent in the project too, where it warned of a pair
    the parent's shape takes. Reviewed the same day, and the findings fixed: core's types, the languages a base
    extends in turn and a misspelt type are counted now, so a misspelt parent no longer hides it. Not yet in a
    release: the skill keeps saying that nothing checks those pairs until a release of the studio carries it.
- [ ] **A parent the extended language does not have** (`am4:BusinessActr`) is only a warning, and the generated
  ontology then names a type that does not exist. An error, with the nearest name as a suggestion, would stop
  it.
- [ ] **Rules beyond domain and range.** Editing the matrix does not change a relationship's `domain` and
  `range`, which the ontology writes as `arch:domainIncludes` and `arch:rangeIncludes`. A rule beyond them
  leaves the ontology naming fewer types than the shapes allow. The skill notes this since 0.1.1. The studio
  could note it too, or offer to add the type.
- [ ] **A predicate label left from before.** A renamed predicate keeps the label written for the old one
  (`covers`, labelled "governs"), and the ontology carries it. The skill notes a label with none of the
  predicate's words. The studio could do the same, or clear a label that was the old predicate's own words.
- [ ] **Placeholder IRIs.** The pattern `/\.example\.|example\.(org|com|net)/` misses names under the reserved
  `.example`, and `.test`, `.invalid` and `localhost`: `https://meta.acme.example/` passes as a real address.
- [ ] **A form field whose values cannot be what its property holds.** `lint` reports a datatype only beside a
  value class ("combines a literal datatype with a resource constraint"). A datatype alone on a relationship's
  predicate fails every link from the form's types, as the values are elements; a value class alone on an
  attribute fails every value. The page's new field starts with `xsd:string` (below), so the first is one
  forgotten click away. The skill warns of both since 0.1.2.
- [ ] **Relationship letters.** `lint` notes a missing letter only: not one that two relationships share, nor
  one the extended language has (`c`, ArchiMate 4.0's Composition, for an own relationship). A relationship
  table that shows both cannot tell them apart. The skill notes both since 0.1.2.

### The generator and the page

- [ ] **A relationship's predicate under an external parent's.** For a parent in the project, the predicate is
  written as `rdfs:subPropertyOf` the parent's predicate. For a parent from a base, only the class is a
  subclass: "its predicate is unknown here" (`generator.js`). The base's project names it, though: `composedOf`
  for `am4:Composition`, `accesses` for `am4:Access`.
- [ ] **The generated README's plurals:** "1 abstract element types", "1 relationship proposal orders".
- [ ] **Items added in the page lack fields that `normalize` fills in.** `addCategory`, for one, writes no
  `standsFor`. After such an edit, Save project writes a file that differs from what the page writes for the same
  project once opened again. The skill fills those fields in when it takes the file back.
- [ ] **A new form field's defaults** (`viewForms` in `app.js`): `datatype: "xsd:string"` and `maxCount: 1`. On a
  relationship's predicate the datatype is wrong, and a maximum of 1 turns "each product exposes at least one
  port" into "exactly one". A field could start empty, or take its datatype or value class from the property
  its path names.
- [ ] **A relationship's look when its parent changes.** Changing the parent in the page keeps the line and ends:
  a relationship moved from `am4:Aggregation` to `am4:Composition` kept the hollow diamond. The page could offer
  the new parent's look. The skill's `pickup` lists such a change, with how the new parent is drawn.
- [ ] **Form shapes.** A form named `AlertForm` becomes `AlertForm-Form`; and a form's property has no
  `sh:message`, where the generated shapes have one.
- [ ] **Forms count links from the target type only.** A field's path is a predicate, so "a machine is in at
  most one line", a count of the links to a type, cannot be written. `sh:inversePath` would allow it.
- [ ] **`dct:publisher` is language-tagged** (`"Acme"@en`), **`dct:creator` is not** (`"Acme Site Reliability
  Team"`), in the documents' headers. Both name an agent; one form for both.
- [ ] **A line break in the qualified properties' definitions:** "…to a Dependency qualified
  relationship\nresource." in every generated ontology.
- [ ] **A finding on the rules tab opens the matrix without its relationship.** `openFinding` sets `ui.sel.rules`,
  while the matrix shows `ui.matrixRel`; and the relationship's own page does not show the finding. Seen on
  2026-12-17, building the check above.
- [ ] **Core viewpoints not imported.** The viewpoints document names `archvp:` terms
  (`archvp:EnterpriseArchitect`, `archvp:Designing`) and imports only `arch:` and its own ontology. To decide
  whether it should import core-viewpoints, so that a reader following the imports finds those terms.

### The round trip

- [ ] **`la-studio serve FILE`,** opening the page with a given project. Today the person chooses Open… and the
  file.
- [ ] **Saving back to the file it was opened from,** where the browser allows it, instead of a download the agent
  then has to find.
- [ ] **`la-studio format FILE`,** writing a project as Save project writes it. The skill mirrors `normalize` in
  Python for this, and a test there compares the two.

## Status

Raised on 2026-12-17, the items of the second and third runs added the same day. The first item, rules against a
parent from an extended language, was built the same day, for the next release; the others are to decide.

## To read

- In linked-archi-metamodelling: `skills/linked-archi-metamodel/references/studio-round-trip.md` and
  `references/project-format.md`, which say what the agent relies on.
- Here: `js/lint.js` (the checks), `js/generator.js` (the ontology, the forms and the README), `js/app.js`
  (`addCategory`, `viewForms`).
