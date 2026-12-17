/*
 * Linked.Archi Metamodel Studio — checks.
 *
 * Problems that would make the generated documents wrong ("error"), or a metamodel that is
 * valid RDF but probably not what its author meant ("warning"), or worth a look ("info").
 * Each finding names the tab and item to open, so the UI can jump to it.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./core.js"));
  else root.LAStudio = Object.assign(root.LAStudio || {}, { lint: factory(root.LAStudio.core) });
})(typeof self !== "undefined" ? self : this, function (core) {
  "use strict";

  /**
   * `opts.bases`: the languages the project extends, as core.basesFor gives them. A reference into one of them must
   * name a type it defines (SReq 12.5), and a relationship's rules stay within a base's above it (SReq 12.8).
   * `opts.candidates`: what core.basesFor chose them from, for the languages the bases extend in turn (SD-25).
   */
  /** "a relationship", "an element", "an attribute". */
  const aKind = (kind) => `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}`;

  function lint(project, opts) {
    const out = [];
    const add = (level, tab, id, message) => out.push({ level, tab, id, message });
    const m = project.meta;
    const ns = core.namespaces(project);
    const baseTypes = new Map();
    for (const b of (opts && opts.bases) || []) {
      const kinds = new Map();
      for (const e of b.project.elements || []) kinds.set(e.id, "element");
      for (const r of b.project.relationships || []) kinds.set(r.id, "relationship");
      for (const a of b.project.attributes || []) kinds.set(a.id, "attribute");
      baseTypes.set(b.prefix, { title: b.title, kinds });
    }
    /** For a reference into a language the project extends: whether that language defines it, and as what. */
    const checkBase = (tab, id, ref, what, kinds) => {
      if (!core.isCurie(ref)) return false;
      const base = baseTypes.get(ref.slice(0, ref.indexOf(":")));
      if (!base) return false;
      const kind = base.kinds.get(ref.slice(ref.indexOf(":") + 1));
      if (!kind) add("warning", tab, id, `${what} "${ref}" is not a type of ${base.title}.`);
      else if (kinds && !kinds.includes(kind)) add("warning", tab, id, `${what} "${ref}" is ${aKind(kind)} of ${base.title}.`);
      return true;
    };

    // ---- metadata
    if (!core.PREFIX_NAME.test(m.prefix || "")) add("error", "overview", "", `Prefix "${m.prefix}" is not a valid Turtle prefix (letters, digits, - and _; starts with a letter).`);
    if (core.STD_PREFIXES[m.prefix]) add("error", "overview", "", `Prefix "${m.prefix}" is reserved for ${core.STD_PREFIXES[m.prefix]}.`);
    if (!/^https?:\/\/[^\s#]+\/$/.test(m.baseIri || "")) add("error", "overview", "", "Base IRI must be an http(s) IRI ending in \"/\" with no \"#\" (the documents live at <base>onto#, <base>shapes#, …).");
    if (/\.example\.|example\.(org|com|net)/.test(m.baseIri || "")) add("info", "overview", "", "The base IRI is a placeholder (example.org). Set the IRI the documents will be published at.");
    if (!core.LOCAL_NAME.test(m.name || "")) add("error", "overview", "", `Metamodel name "${m.name}" must be a local name (letters, digits, - and _).`);
    if (!/^[a-z0-9][a-z0-9.-]*$/.test(m.slug || "")) add("error", "overview", "", "File slug must be lower case letters, digits, '.' and '-'.");
    if (!m.title) add("warning", "overview", "", "The metamodel has no title.");
    if (!m.description) add("info", "overview", "", "Add a description: it becomes dct:description on every document.");
    for (const d of ["created", "modified"]) if (m[d] && !/^\d{4}-\d{2}-\d{2}$/.test(m[d])) add("error", "overview", "", `${d} must be a date (YYYY-MM-DD).`);
    for (const imp of m.imports || []) {
      if (!core.PREFIX_NAME.test(imp.prefix || "")) add("error", "overview", "", `Import prefix "${imp.prefix}" is invalid.`);
      if (!/^https?:\/\/.+[#/]$/.test(imp.namespace || "")) add("error", "overview", "", `Import ${imp.prefix}: namespace must be an IRI ending in # or /.`);
      if (imp.prefix in core.STD_PREFIXES || [m.prefix, m.prefix + "sh", m.prefix + "tax", m.prefix + "vp", m.prefix + "not", m.prefix + "mm"].includes(imp.prefix)) add("error", "overview", "", `Import prefix "${imp.prefix}" clashes with a prefix the generator uses.`);
      const pinProblem = core.basePinProblem(imp);
      if (pinProblem) add("error", "overview", "", `Import ${imp.prefix}: ${pinProblem}`);
      else if (imp.base && opts && opts.bases && !baseTypes.has(imp.prefix)) {
        add("warning", "overview", "", `Import ${imp.prefix}: version ${imp.base.version} of ${imp.base.metamodelIri} is not loaded.`);
      }
    }

    // ---- id uniqueness and syntax, per namespace
    for (const scope of Object.keys(core.SCOPES)) {
      const seen = new Map();
      for (const id of core.idsInScope(project, scope)) seen.set(id, (seen.get(id) || 0) + 1);
      for (const [id, n] of seen) if (n > 1) add("error", tabForScope(scope), id, `"${id}" is used ${n} times in the ${scope} namespace; ids must be unique there.`);
    }
    const checkId = (tab, item, what) => {
      if (!core.LOCAL_NAME.test(item.id || "")) add("error", tab, item.id, `${what} id "${item.id}" is not a valid local name.`);
    };
    const checkTexts = (tab, id, values, what) => {
      if (values === undefined) return;
      if (!values || typeof values !== "object" || Array.isArray(values) || Object.entries(values).some(([lang, value]) =>
        (lang !== "" && !/^[A-Za-z]+(?:-[A-Za-z0-9]+)*$/.test(lang)) || typeof value !== "string" || !value.trim())) {
        add("error", tab, id, `${what} must map language tags to nonempty text.`);
      }
    };

    // ---- references resolve
    const idx = core.conceptIndex(project);
    const knownPrefix = (ref) => !core.isCurie(ref) || ref.split(":")[0] in ns;
    const checkRef = (tab, id, ref, what, kinds) => {
      if (/^https?:\/\//.test(ref)) return;
      if (!knownPrefix(ref)) { add("error", tab, id, `${what} "${ref}" uses an undeclared prefix. Add it under Imports.`); return; }
      if (!idx.has(ref) && checkBase(tab, id, ref, what, kinds)) return;
      const hit = idx.get(ref);
      if (!hit && !core.isCurie(ref)) add("error", tab, id, `${what} "${ref}" is not defined.`);
      else if (hit && kinds && !kinds.includes(hit.kind)) add("warning", tab, id, `${what} "${ref}" is ${aKind(hit.kind)}.`);
    };

    // ---- elements
    const elemIds = new Set(project.elements.map((e) => e.id));
    for (const e of project.elements) {
      checkId("elements", e, "Element");
      checkTexts("elements", e.id, e.labels, "Element labels");
      if (!e.label) add("info", "elements", e.id, `${e.id} has no label; "${core.humanize(e.id)}" will be used.`);
      if (!e.definition && !e.abstract) add("warning", "elements", e.id, `${e.id} has no definition.`);
      for (const p of e.parents) checkRef("elements", e.id, p, `Parent of ${e.id}`, ["element"]);
      if (e.parents.includes(e.id) || core.ancestors(project, e.id).has(e.id)) add("error", "elements", e.id, `${e.id} inherits from itself.`);
      for (const c of e.categories) if (!project.taxonomy.categories.some((x) => x.id === c)) add("error", "elements", e.id, `${e.id}: taxonomy category "${c}" does not exist.`);
      if (!e.abstract && m.assets.taxonomy && project.taxonomy.categories.length && !e.categories.length) add("info", "elements", e.id, `${e.id} is in no taxonomy category, so it will not appear in the palette groups.`);
      if (e.abstract && !Array.from(core.descendants(project, e.id)).some((d) => d !== e.id)) add("info", "elements", e.id, `${e.id} is abstract and nothing specializes it.`);
      const n = e.notation || {};
      for (const k of ["fill", "stroke", "font"]) if (n[k] && !/^#[0-9a-fA-F]{6}$/.test(n[k])) add("warning", "elements", e.id, `${e.id}: ${k} colour "${n[k]}" is not #rrggbb.`);
      if (n.shape && !core.resolveShape(project, n.shape)) add("error", "elements", e.id, `${e.id}: shape "${n.shape}" is neither a core-vis shape nor an own shape.`);
    }

    // ---- own shapes (SReq 6.5)
    const notationNames = new Set([core.notationSetName(project)]
      .concat(project.elements.map((e) => `${e.id}Notation`), project.relationships.map((r) => `${r.id}Notation`)));
    if (m.notationSetName && !core.LOCAL_NAME.test(m.notationSetName)) add("error", "notation", "", `Notation set name "${m.notationSetName}" is not a valid local name.`);
    for (const s of project.shapes) {
      checkId("notation", s, "Shape");
      if (!s.outline) add("error", "notation", s.id, `Shape ${s.id} has no outline path, so nothing can draw it.`);
      if (s.fallback && !core.CORE_SHAPES[s.fallback]) add("error", "notation", s.id, `Shape ${s.id}: fallback "${s.fallback}" is not a core-vis shape.`);
      if (notationNames.has(s.id)) add("error", "notation", s.id, `Shape ${s.id} has the IRI of a notation descriptor or of the notation set.`);
    }

    // ---- relationships
    const relById = new Map(project.relationships.map((r) => [r.id, r]));
    const above = rulesAbove(project, (opts && opts.bases) || [], opts && opts.candidates);
    const predicates = new Map();
    for (const r of project.relationships) {
      checkId("relationships", r, "Relationship");
      const pred = r.predicate || core.suggestPredicate(r.id);
      if (!core.LOCAL_NAME.test(pred)) add("error", "relationships", r.id, `${r.id}: predicate "${pred}" is not a valid local name.`);
      if (elemIds.has(pred)) add("error", "relationships", r.id, `${r.id}: predicate "${pred}" is also an element id.`);
      if (!predicates.has(pred)) predicates.set(pred, []);
      predicates.get(pred).push(r.id);
      if (!r.notation) add("info", "relationships", r.id, `${r.id} has no notation letter (skos:notation), which relationship tables use.`);
      if (!r.definition) add("warning", "relationships", r.id, `${r.id} has no definition.`);
      if (r.parent && !relById.has(r.parent) && !core.isCurie(r.parent)) add("error", "relationships", r.id, `${r.id}: parent relationship "${r.parent}" does not exist.`);
      if (r.parent && core.isCurie(r.parent)) checkBase("relationships", r.id, r.parent, `Parent of ${r.id}`, ["relationship"]);
      for (const d of r.domain) checkRef("relationships", r.id, d, `Domain of ${r.id}`, ["element"]);
      for (const d of r.range) checkRef("relationships", r.id, d, `Range of ${r.id}`, ["element"]);
      for (const c of r.categories) if (!project.taxonomy.categories.some((x) => x.id === c)) add("error", "relationships", r.id, `${r.id}: taxonomy category "${c}" does not exist.`);
      const st = r.style || {};
      if (st.line && !core.LINE_STYLES.includes(st.line)) add("error", "relationships", r.id, `${r.id}: line style "${st.line}" is not one of ${core.LINE_STYLES.join(", ")}.`);
      for (const end of ["source", "target"]) if (st[end] && !core.DECORATIONS.includes(st[end])) add("error", "relationships", r.id, `${r.id}: ${end} end "${st[end]}" is not one of ${core.DECORATIONS.join(", ")}.`);
      if (st.stroke && !/^#[0-9a-fA-F]{6}$/.test(st.stroke)) add("warning", "relationships", r.id, `${r.id}: colour "${st.stroke}" is not #rrggbb.`);
      // Child rules should stay inside those above it (an instance of the child is one of every type above it).
      const outside = above.beyond(r);
      if (outside) add("warning", "rules", r.id, outside);
    }
    for (const [pred, rels] of predicates) {
      if (rels.length < 2) continue;
      const roots = rels.filter((id) => !rels.includes((relById.get(id) || {}).parent));
      if (roots.length > 1) add("error", "relationships", rels[0], `Predicate "${pred}" is shared by ${rels.join(", ")}, which are not subtypes of one another.`);
    }
    for (const a of project.attributes) {
      checkId("attributes", a, "Attribute");
      if (elemIds.has(a.id) || relById.has(a.id) || predicates.has(a.id)) add("error", "attributes", a.id, `Attribute "${a.id}" clashes with an element, relationship or predicate.`);
      for (const d of a.domain) checkRef("attributes", a.id, d, `Domain of ${a.id}`, ["element", "relationship"]);
      if (!core.isCurie(a.datatype || "") || !knownPrefix(a.datatype)) add("error", "attributes", a.id, `${a.id}: datatype "${a.datatype}" must be a CURIE such as xsd:string.`);
    }

    if (project.forms) {
      const tab = "forms";
      const { groups, nodes } = project.forms;
      if (!m.assets.shapes && (groups.length || nodes.length)) add("error", tab, "", "Form definitions require the SHACL shapes asset.");
      const checkFormIds = (items, what) => {
        const ids = new Set();
        for (const item of items) {
          checkId(tab, item, what);
          if (ids.has(item.id)) add("error", tab, item.id, `${what} id "${item.id}" is already used.`);
          ids.add(item.id);
        }
        return ids;
      };
      const groupIds = checkFormIds(groups, "Property group");
      const nodeIds = checkFormIds(nodes, "Form shape");
      const checkOrder = (id, value, what) => {
        if (value !== undefined && (typeof value !== "number" || !/^-?\d+(?:\.\d+)?$/.test(String(value)))) {
          add("error", tab, id, `${what} order must be a decimal number.`);
        }
      };
      const absolute = (v) => /^https?:\/\/[^\s<>"{}|^\x60\\]+$/.test(v);
      const curie = (v) => core.isCurie(v) && knownPrefix(v);
      for (const group of groups) {
        checkTexts(tab, group.id, group.labels, "Property group labels");
        checkOrder(group.id, group.order, "Property group");
      }
      for (const node of nodes) {
        for (const target of node.targetClasses) checkRef(tab, node.id, target, "Form target class", ["element", "relationship"]);
        for (const field of node.fields) {
          const what = `Form field "${field.path}"`;
          if (!(core.LOCAL_NAME.test(field.path) || curie(field.path) || absolute(field.path))) {
            add("error", tab, node.id, `${what} must have a local name, declared CURIE or absolute IRI path.`);
          }
          checkTexts(tab, node.id, field.names, `${what} names`);
          checkOrder(node.id, field.order, what);
          if (field.group && !groupIds.has(field.group)) add("error", tab, node.id, `${what} refers to unknown group "${field.group}".`);
          if (field.node && !nodeIds.has(field.node)) add("error", tab, node.id, `${what} refers to unknown node shape "${field.node}".`);
          if (field.class) checkRef(tab, node.id, field.class, `${what} class`, ["element", "relationship"]);
          if (field.datatype && !(curie(field.datatype) || absolute(field.datatype))) add("error", tab, node.id, `${what} datatype must be a declared CURIE or absolute IRI.`);
          if (field.datatype && (field.class || field.node)) add("error", tab, node.id, `${what} combines a literal datatype with a resource constraint.`);
          for (const key of ["minCount", "maxCount"]) {
            if (field[key] !== undefined && (!Number.isSafeInteger(field[key]) || field[key] < 0)) {
              add("error", tab, node.id, `${what} ${key} must be a nonnegative integer.`);
            }
          }
          if (field.minCount > field.maxCount) add("error", tab, node.id, `${what} minCount exceeds maxCount.`);
        }
      }
    }

    // ---- rules
    const concrete = new Set(core.concreteElements(project));
    let ruleCount = 0;
    for (const [relId, pairs] of Object.entries(project.rules)) {
      if (!relById.has(relId)) { add("error", "rules", relId, `Rules exist for unknown relationship "${relId}".`); continue; }
      for (const key of pairs) {
        ruleCount++;
        const [s, t] = core.splitPair(key);
        for (const x of [s, t]) {
          if (!idx.has(x) && !core.isCurie(x)) add("error", "rules", relId, `${relId}: rule ${s} → ${t} names "${x}", which is not defined.`);
          else if (!idx.has(x)) checkBase("rules", relId, x, `${relId}: rule ${s} → ${t} names`, ["element"]);
        }
        if (!concrete.has(s) || !concrete.has(t)) add("info", "rules", relId, `${relId}: rule ${s} → ${t} uses an abstract or external type; it is kept but not shown in the matrix.`);
      }
    }
    if (m.assets.shapes && project.relationships.length && !ruleCount) add("warning", "rules", "", "No relationship rules: the SHACL shapes will not constrain anything. Fill in the matrix, or seed it from the domain/range guidance.");
    // A type with no rules of its own is held to those of the nearest type above it that has any (SD-25).
    const unconstrained = project.relationships.filter((r) => !(project.rules[r.id] || []).length && !above.held(r));
    if (ruleCount && unconstrained.length) add("info", "rules", "", `Not constrained by any rule: ${unconstrained.map((r) => r.id).join(", ")}.`);

    // ---- taxonomy
    for (const c of project.taxonomy.categories) {
      checkId("taxonomy", c, "Category");
      checkTexts("taxonomy", c.id, c.labels, "Category labels");
      if (c.parent && !project.taxonomy.categories.some((x) => x.id === c.parent)) add("error", "taxonomy", c.id, `Category ${c.id}: parent "${c.parent}" does not exist.`);
      if (hasCycle(project.taxonomy.categories, c.id)) add("error", "taxonomy", c.id, `Category ${c.id} is its own ancestor.`);
      // The type it stands for (SReq 4.6): an element type, and, when it is the project's, one its members agree with.
      if (!c.standsFor) continue;
      checkRef("taxonomy", c.id, c.standsFor, `The type category ${c.id} stands for,`, ["element"]);
      const target = project.elements.find((e) => e.id === c.standsFor);
      if (!target) continue;
      const empty = !core.subcategories(project, c.id).length && !core.categoryMembers(project, c.id, false).length;
      const link = core.compareWithType(project, c.id, c.standsFor);
      if (empty && !target.abstract) add("info", "taxonomy", c.id, `Category ${c.id} has nothing under it and stands for ${c.standsFor}, a concrete type: la-gram reads the category as ${c.standsFor}.`);
      else if (!empty && (link.extra.length || link.missing.length)) {
        const names = (ids) => (ids.length > 1 ? `${ids.slice(0, -1).join(", ")} and ${ids[ids.length - 1]}` : ids[0]);
        const parts = [`Category ${c.id} stands for ${c.standsFor}.`];
        if (link.extra.length) parts.push(`${names(link.extra)} ${link.extra.length === 1 ? "is in it, yet no subtype" : "are in it, yet no subtypes"} of it.`);
        if (link.missing.length) parts.push(`${names(link.missing)} ${link.missing.length === 1 ? "is a subtype" : "are subtypes"} of it, yet not in it.`);
        add("info", "taxonomy", c.id, parts.join(" "));
      }
    }
    // ---- proposal orders (SReq 4.2–4.3)
    const general = project.proposalOrders.filter((o) => !o.domain.length && !o.range.length);
    if (general.length > 1) add("warning", "taxonomy", general[1].id, `${general.length} proposal orders apply to every pair (${general.map((o) => o.id).join(", ")}); a metamodel has one general order, and the others should name the types they apply to.`);
    if (project.proposalOrders.length && !m.assets.taxonomy) add("warning", "taxonomy", "", "Proposal orders are written in the taxonomy document, which is not shipped: they will be left out.");
    for (const o of project.proposalOrders) {
      checkId("taxonomy", o, "Proposal order");
      if (!o.members.length) add("warning", "taxonomy", o.id, `Proposal order ${o.id} lists no relationship type; it is not written.`);
      for (const id of o.members) if (!relById.has(id)) add("error", "taxonomy", o.id, `Proposal order ${o.id} names "${id}", which is not a relationship type.`);
      const repeated = o.members.filter((id, i) => o.members.indexOf(id) !== i);
      if (repeated.length) add("warning", "taxonomy", o.id, `Proposal order ${o.id} lists ${repeated[0]} more than once.`);
      for (const d of o.domain) checkRef("taxonomy", o.id, d, `Source type of ${o.id}`, ["element"]);
      for (const d of o.range) checkRef("taxonomy", o.id, d, `Target type of ${o.id}`, ["element"]);
    }

    // ---- orders, the palette grouping and the diagram group order (SReq 4.4–4.5, SD-14)
    const catIds = new Set(project.taxonomy.categories.map((c) => c.id));
    const collections = [["paletteGrouping", "The palette grouping"], ["diagramGroupOrder", "The diagram group order"]]
      .map(([key, what]) => [project.taxonomy[key] || { id: "", members: [] }, what]).filter(([c]) => (c.members || []).length);
    const taxNames = new Set(core.idsInScope(project, "taxonomy").concat(collections.map(([c]) => c.id)));
    for (const c of project.taxonomy.categories) {
      if (!core.narrowerOrder(project, c.id).explicit) continue;
      const name = core.orderName(c.id);
      if (taxNames.has(name)) add("error", "taxonomy", c.id, `The order of ${c.id} is written as ${name}, which is also the id of something else in the taxonomy. Rename one of them.`);
    }
    for (const [coll, what] of collections) {
      if (!core.LOCAL_NAME.test(coll.id || "")) add("error", "taxonomy", "", `${what}'s id "${coll.id}" is not a valid local name.`);
      else if (core.idsInScope(project, "taxonomy").includes(coll.id)) add("error", "taxonomy", "", `${what} is written as ${coll.id}, which is also the id of a category or a proposal order.`);
      for (const id of coll.members) if (!catIds.has(id)) add("error", "taxonomy", "", `${what} names "${id}", which is not a category.`);
      const repeated = coll.members.filter((id, i) => coll.members.indexOf(id) !== i);
      if (repeated.length) add("warning", "taxonomy", "", `${what} lists ${repeated[0]} more than once.`);
      if (!m.assets.taxonomy) add("warning", "taxonomy", "", `${what} is written in the taxonomy document, which is not shipped: it will be left out.`);
    }
    if (collections.length === 2 && collections[0][0].id === collections[1][0].id) add("error", "taxonomy", "", `The palette grouping and the diagram group order are both written as ${collections[0][0].id}.`);

    // ---- viewpoints
    const vpIds = (list) => new Set(list.map((x) => x.id));
    const stakeholders = vpIds(project.stakeholders), concerns = vpIds(project.concerns), purposes = vpIds(project.purposes), vcats = vpIds(project.viewpointCategories);
    const vpRef = (set, ref) => set.has(ref) || core.isCurie(ref) || /^https?:/.test(ref);
    for (const c of project.viewpointCategories) {
      checkId("viewpoints", c, "Viewpoint category");
      if (c.parent && !vcats.has(c.parent)) add("error", "viewpoints", c.id, `Viewpoint category ${c.id}: parent "${c.parent}" does not exist.`);
      if (hasCycle(project.viewpointCategories, c.id)) add("error", "viewpoints", c.id, `Viewpoint category ${c.id} is its own ancestor.`);
    }
    for (const v of project.viewpoints) {
      checkId("viewpoints", v, "Viewpoint");
      if (!v.concepts.length) add("warning", "viewpoints", v.id, `Viewpoint ${v.id} includes no concepts.`);
      for (const c of v.concepts) checkRef("viewpoints", v.id, c, `Concept in ${v.id}`);
      for (const s of v.stakeholders) if (!vpRef(stakeholders, s)) add("error", "viewpoints", v.id, `${v.id}: stakeholder "${s}" is not defined.`);
      for (const s of v.concerns) if (!vpRef(concerns, s)) add("error", "viewpoints", v.id, `${v.id}: concern "${s}" is not defined.`);
      for (const s of v.purposes) if (!vpRef(purposes, s)) add("error", "viewpoints", v.id, `${v.id}: purpose "${s}" is not defined.`);
      for (const s of v.categories) if (!vcats.has(s)) add("error", "viewpoints", v.id, `${v.id}: category "${s}" is not defined.`);
      if (!v.stakeholders.length) add("info", "viewpoints", v.id, `Viewpoint ${v.id} targets no stakeholder.`);
      if (!v.concerns.length) add("info", "viewpoints", v.id, `Viewpoint ${v.id} frames no concern.`);
      if (!v.viewTypes.length) add("info", "viewpoints", v.id, `Viewpoint ${v.id} has no view type (Diagram, Catalog, Matrix).`);
    }
    for (const list of [project.stakeholders, project.concerns, project.purposes]) for (const x of list) checkId("stakeholders", x, "Item");
    for (const s of project.stakeholders) for (const c of s.concerns) if (!vpRef(concerns, c)) add("error", "stakeholders", s.id, `${s.id}: concern "${c}" is not defined.`);
    if (m.assets.viewpoints && !project.viewpoints.length) add("info", "viewpoints", "", "No viewpoints yet: a metamodel usually ships at least one.");

    // ---- external concepts
    for (const x of project.externalConcepts) {
      if (!core.isCurie(x.ref || "")) add("error", "overview", x.ref, `External concept "${x.ref}" must be a CURIE (prefix:Name).`);
      else if (!knownPrefix(x.ref)) add("error", "overview", x.ref, `External concept "${x.ref}" uses an undeclared prefix.`);
      else checkBase("overview", x.ref, x.ref, "External concept", [x.kind || "element"]);
    }

    const order = { error: 0, warning: 1, info: 2 };
    return out.sort((a, b) => order[a.level] - order[b.level]);
  }

  function tabForScope(scope) {
    return { concept: "elements", taxonomy: "taxonomy", viewpoint: "viewpoints", notation: "notation" }[scope];
  }

  function hasCycle(list, id) {
    const byId = new Map(list.map((x) => [x.id, x]));
    const seen = new Set();
    let cur = byId.get(id);
    while (cur && cur.parent) {
      if (cur.parent === id || seen.has(cur.parent)) return true;
      seen.add(cur.parent);
      cur = byId.get(cur.parent);
    }
    return false;
  }

  const ARCH = core.STD_PREFIXES.arch;
  const MODEL_CONCEPT = ARCH + "ModelConcept";
  /** Core's model concepts with the type above each (core-onto), which a project or a base may name as parents. */
  const CORE_SUPERS = [["Element", "ModelConcept"], ["QualifiedRelationship", "ModelConcept"], ["View", "ModelConcept"],
    ["Stakeholder", "Element"], ["Association", "QualifiedRelationship"], ["DependsOn", "QualifiedRelationship"],
    ["HasPart", "QualifiedRelationship"], ["Refines", "QualifiedRelationship"]];

  /**
   * The check of a relationship type's rules against those above it (SReq 8.1, 12.8, SD-25): `beyond(r)` says what it
   * finds, or ""; `held(r)` whether a type above `r` has rules. The rules that apply are the nearest type's above it
   * that has any, in the project, in a base, or in a language a base extends in turn. A base keeps its rules only
   * when the studio carries it: one loaded in the browser, or a host's, has none, and nothing is compared. A pair is
   * within them when one of theirs covers both its ends, each that pair's type or a subtype of it, as sh:class reads
   * them. A base writes its pairs in its own names (`Node|Node`), and the project in its own (`Cluster`, `am4:Node`),
   * so both are read as IRIs. A pair is not counted when a supertype of a language the studio does not have might
   * make it within: such a supertype is never one of the project's own. A type of core, of the project or of a base
   * that is not defined is no such supertype: lint reports it apart, and the pair is counted.
   */
  function rulesAbove(project, bases, candidates) {
    /** The IRI of a name as a project writes it: an id in `local`, a CURIE in its prefix's namespace; null if unknown. */
    const reader = (prefixes, local) => (ref) => {
      if (typeof ref !== "string" || !ref) return null;
      if (/^https?:\/\//.test(ref)) return ref;
      if (!core.isCurie(ref)) return local + ref;
      const namespace = prefixes[ref.slice(0, ref.indexOf(":"))];
      return namespace ? namespace + ref.slice(ref.indexOf(":") + 1) : null;
    };
    /** The names in a list a hand-edited file may hold as something else. */
    const names = (x) => (Array.isArray(x) ? x.filter((y) => typeof y === "string" && y) : []);
    const own = core.conceptNamespace(project);
    const iri = reader(core.namespaces(project), own);
    const supers = new Map(CORE_SUPERS.map(([type, parent]) => [ARCH + type, [ARCH + parent]]));
    const note = (type, parents) => { if (type) supers.set(type, (supers.get(type) || []).concat(parents)); };
    const known = [ARCH, own];
    const holders = new Map();
    /** A language's types and rules, the project's own or a base's. */
    const read = (p, iriOf, base, name) => {
      for (const e of p.elements || []) note(iriOf(e.id), names(e.parents).length ? names(e.parents).map(iriOf) : [iriOf(core.ELEMENT_ROOT)]);
      for (const r of p.relationships || []) {
        note(iriOf(r.id), [iriOf(typeof r.parent === "string" && r.parent ? r.parent : core.RELATIONSHIP_ROOT)]);
        const keys = names((p.rules || {})[r.id]);
        if (keys.length && iriOf(r.id)) holders.set(iriOf(r.id), { keys, iriOf, base, name: name(r.id) });
      }
    };
    read(project, iri, null, (id) => id);
    // An outside type the project declares with its parents; the importer declares some with none, which say nothing.
    for (const x of project.externalConcepts || []) if (names(x.parents).length) note(iri(x.ref), names(x.parents).map(iri));
    // Each base, then the languages it extends in turn that the studio has too: cloudplatform's types stand on
    // ArchiMate 4.0's also in a project that extends cloudplatform alone.
    const queue = bases.slice();
    const done = new Set([own]);
    while (queue.length) {
      const b = queue.shift();
      if (!b || !b.project || done.has(b.namespace)) continue;
      done.add(b.namespace);
      known.push(b.namespace);
      const prefixes = b.project.meta ? core.namespaces(b.project) : core.STD_PREFIXES;
      read(b.project, reader(prefixes, b.namespace), b, (id) => `${b.prefix}:${id}`);
      if (candidates && b.project.meta) queue.push(...core.basesFor(b.project, candidates));
    }

    const ups = new Map();
    /** Every type `type` is or specializes, and whether some of them are of a language the studio does not have. */
    const up = (type) => {
      if (!type) return null;
      if (ups.has(type)) return ups.get(type);
      const types = new Set([MODEL_CONCEPT]);
      let open = false;
      const queue = [type];
      while (queue.length) {
        const x = queue.shift();
        if (!x) { open = true; continue; }
        if (types.has(x)) continue;
        types.add(x);
        if (supers.has(x)) queue.push(...supers.get(x));
        else if (!known.some((namespace) => x.startsWith(namespace))) open = true;
      }
      ups.set(type, { types, open });
      return ups.get(type);
    };
    /** Whether an end may be of `type`: it is, or a supertype not known may be. */
    const may = (end, type) => end.types.has(type) || (end.open && !type.startsWith(own));
    /** The nearest type above `r` with rules: { at, holder }, or null. */
    const nearest = (r) => {
      if (typeof r.parent !== "string" || !r.parent) return null;
      const seen = new Set([iri(r.id)]);
      let at = iri(r.parent);
      while (at && !seen.has(at) && !holders.has(at)) {
        seen.add(at);
        at = (supers.get(at) || [])[0];
      }
      return at && !seen.has(at) ? { at, holder: holders.get(at) } : null;
    };

    const beyond = (r) => {
      const keys = names(project.rules[r.id]);
      const found = keys.length ? nearest(r) : null;
      if (!found) return "";
      const { at, holder } = found;
      if (!holder.pairs) {
        holder.list = holder.keys.map((key) => core.splitPair(key).map(holder.iriOf)).filter(([s, t]) => s && t);
        holder.pairs = new Set(holder.list.map(([s, t]) => s + " " + t));
      }
      const extra = keys.filter((key) => {
        const [s, t] = core.splitPair(key).map((x) => up(iri(x)));
        if (!s || !t) return false;
        for (const x of s.types) for (const y of t.types) if (holder.pairs.has(x + " " + y)) return false;
        return !((s.open || t.open) && holder.list.some(([x, y]) => may(s, x) && may(t, y)));
      });
      if (!extra.length) return "";
      const example = extra.sort()[0].replace("|", " → ");
      const shape = holder.base ? `${holder.base.title}'s shape for ${holder.name}` : `${holder.name}'s shape`;
      const when = holder.base ? `when ${holder.base.title}'s shapes and the ontologies are loaded with the data` : "when the ontology is loaded with the data";
      if (at === iri(r.parent)) {
        return `${r.id} allows ${extra.length} pair(s) its parent ${r.parent} does not (e.g. ${example}). ${holder.base ? shape : "The parent's shape"} also applies to ${r.id} ${when}.`;
      }
      return `${r.id} allows ${extra.length} pair(s) ${holder.name} does not (e.g. ${example}). Its parent ${r.parent} has no rules of its own, so ${shape} applies to it and to ${r.id} ${when}.`;
    };
    return { beyond, held: (r) => !!nearest(r) };
  }

  return { lint };
});
