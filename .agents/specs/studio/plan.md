# Plan: Metamodel Studio

The studio becomes the metamodel authoring engine behind the workspace's Administration screens (agreed
2026-11-21; platform decision PD-16, accepted on 2026-11-24, in `linked-archi-platform/docs/decisions.md`). The platform's
`docs/plan.md` carries these steps as tickets A1–A4. Baseline: **21 November 2026**. Since 2026-12-15 the workspace
frames the studio's own page in *Administration → Metamodel sets* rather than building screens of its own on the
engine (platform decision PD-21, which supersedes that part of PD-16; SD-23).

```mermaid
flowchart LR
    A1[A1 align with core, core-vis and the kernel] --> A2[A2 shared engine package]
    PD16[platform decision PD-16] --> A2
    A2 --> A3[A3 extension projects]
    S01[meta S01: SHACL form annotations] --> A4[A4 form authoring]
    A3 --> A4
    A3 --> W08[workspace W08 Metamodel sets, framing the studio]
    A4 --> W08
    PD21[platform decision PD-21] --> Host[host mode]
    A3 --> Host
    Host --> W08
    A3 --> F05[platform F05 stores and serves generated sets]
    K02[kernel K02 frozen API] -. the studio's calls are an input .-> A2
```

| Step | Work | Done when |
|---|---|---|
| **A1** | Notation in core-vis terms; proposal orders as core 0.6.0 defines them; the taxonomy as a plain concept scheme; `vann:` on every document; N3.js 2.13.12; fixtures copied from the kernel's assets; the ArchiMate 4.0 template from the published documents; the kernel checks | `npm run test:kernel` passes: the kernel reads every shape, line, line end and proposal order a project gives, and importing the published ArchiMate 4.0 keeps its 44 shapes and 9 proposal orders. `npm test` and the Python tests pass |
| **A2** | The typed `@linked.archi/metamodel-engine` package in `packages/engine` shares the project, generator, importer and checks with the Studio. The kernel suite runs against its archive. The owner selected public npm (SD-11). | The local archive works in Node and a TypeScript browser consumer. Registry release qualification and further kernel API qualification follow. |
| **A3** | Extension projects with a pinned base metamodel and generated additions. The studio shows the base and checks references into it (SReq 12). The project records the base manifest, its language version and the versioned ontology IRI. | An extension adding a type and field to ArchiMate 4.0 loads alongside the base in both la-gram and the workspace. The same project mechanism applies to other published metamodels. |
| **A4** | What the workspace's forms need (after S01): SHACL property groups, field order and names, language-tagged ontology and taxonomy labels, link and nested fields, tags, roles, lifecycle | the workspace's fact sheet, or the kernel's form builder after K02, shows the sections and fields as authored |
| **Host mode** | The page framed by a host, `index.html?host`, over one message port: a new extension at the host's address, or a revision opened only when it comes back exactly, with the platform's address and revision rules said while editing. The package `@linked.archi/metamodel-studio`, with the contract `host.d.ts` (SReq 14, SD-23, SD-24) | The page's checks open a new extension and revisions in a host's page under a strict content security policy, and a host's TypeScript compiles against the contract from the installed package |

The workspace's W01–W05 do not wait for this plan. W08 and F05 start after A3, and after A4 for fields that need
S01's terms; W08 frames the studio from the release that carries the host mode. la-gram has one small task of its own: uploading several files at once, so a generated set loads in one
step.
