/*
 * Linked.Archi Metamodel Studio — importer.
 *
 * Reads existing Linked.Archi documents (ontology, SHACL shapes, taxonomy, viewpoints,
 * manifest — any subset, in any order) back into a studio project, so a published
 * metamodel such as ArchiMate 4.0 can be used as the starting point for a new one.
 *
 * Needs N3.js (vendor/n3.min.js, the browser bundle of N3.js 2.13.12): window.N3 in the browser. Under Node the
 * same file is evaluated inside a function and N3 taken from it, so there is no global and nothing to install
 * (SD-8). The generator is for roundTrip(), which generates what it imported (SD-23).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./core.js"), require("#studio-n3"), require("./generator.js"));
  } else {
    root.LAStudio = Object.assign(root.LAStudio || {}, { importer: factory(root.LAStudio.core, root.N3, root.LAStudio.generator) });
  }
})(typeof self !== "undefined" ? self : this, function (core, N3, generator) {
  "use strict";

  const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
  const RDFS = "http://www.w3.org/2000/01/rdf-schema#";
  const OWL = "http://www.w3.org/2002/07/owl#";
  const SKOS = "http://www.w3.org/2004/02/skos/core#";
  const SH = "http://www.w3.org/ns/shacl#";
  const DCT = "http://purl.org/dc/terms/";
  const VANN = "http://purl.org/vocab/vann/";
  const BIBO = "http://purl.org/ontology/bibo/";
  const ARCH = "https://meta.linked.archi/core#";
  const ARCHVP = "https://meta.linked.archi/core-viewpoints#";
  const ISO_THES = core.STD_PREFIXES["iso-thes"];
  const VIS = core.VIS;

  class Graph {
    constructor() {
      this.sp = new Map(); // s -> p -> [o]
      this.po = new Map(); // p -> o(key) -> [s]
      this.prefixes = {};
    }

    add(q) {
      const s = q.subject.value, p = q.predicate.value, o = q.object;
      if (!this.sp.has(s)) this.sp.set(s, new Map());
      const m = this.sp.get(s);
      if (!m.has(p)) m.set(p, []);
      m.get(p).push(o);
      const ok = o.termType + ":" + o.value;
      if (!this.po.has(p)) this.po.set(p, new Map());
      const n = this.po.get(p);
      if (!n.has(ok)) n.set(ok, []);
      n.get(ok).push(s);
    }

    objects(s, p) { return ((this.sp.get(s) || new Map()).get(p) || []); }
    iris(s, p) { return this.objects(s, p).filter((o) => o.termType === "NamedNode").map((o) => o.value); }
    subjects(p, oIri) { return ((this.po.get(p) || new Map()).get("NamedNode:" + oIri) || []); }
    has(s, p, oIri) { return this.iris(s, p).includes(oIri); }
    types(s) { return this.iris(s, RDF + "type"); }

    /** Preferred literal: lang, then no lang, then any. */
    text(s, p, lang) {
      const lits = this.objects(s, p).filter((o) => o.termType === "Literal");
      const pick = lits.find((o) => o.language === lang) || lits.find((o) => !o.language) || lits[0];
      return pick ? pick.value : "";
    }

    texts(s, p, lang) {
      const lits = this.objects(s, p).filter((o) => o.termType === "Literal");
      const own = lits.filter((o) => o.language === lang || !o.language);
      return (own.length ? own : lits).map((o) => o.value);
    }

    list(head) {
      const out = [];
      let node = head;
      let guard = 0;
      while (node && node.value !== RDF + "nil" && guard++ < 10000) {
        const first = this.objects(node.value, RDF + "first")[0];
        if (first) out.push(first);
        node = this.objects(node.value, RDF + "rest")[0];
      }
      return out;
    }
  }

  /** One Turtle document's statements; `prefixes` collects the prefixes it declares. A document that does not parse throws, naming it. */
  function parseDocument(doc, prefixes) {
    const parser = new N3.Parser({ format: "text/turtle", baseIRI: doc.baseIRI });
    try {
      return parser.parse(doc.text, null, (prefix, iri) => {
        if (prefixes && prefix && !(prefix in prefixes)) prefixes[prefix] = iri.value || String(iri);
      });
    } catch (err) {
      throw new Error(`${doc.name || "document"}: ${err.message}`);
    }
  }

  function parseAll(documents) {
    const g = new Graph();
    // The file each ontology header is in: its name gives the slug back (SD-23).
    g.ontologyFiles = new Map();
    for (const doc of documents) {
      for (const q of parseDocument(doc, g.prefixes)) {
        g.add(q);
        if (q.predicate.value === RDF + "type" && q.object.value === OWL + "Ontology" && q.subject.termType === "NamedNode" && doc.name) {
          g.ontologyFiles.set(q.subject.value, doc.name);
        }
      }
    }
    return g;
  }

  /** For base authoring, a manifest URL is enough to find its ontology and taxonomy (SReq 12.6). */
  function baseDocumentIris(document, definition) {
    const graph = parseAll([document]);
    const manifests = graph.subjects(RDF + "type", ARCH + "Metamodel").filter((iri) =>
      (!definition.base || iri === definition.base.metamodelIri) &&
      graph.iris(iri, ARCH + "modelConcepts").some((iri) => iri.replace(/#$/, "") === definition.namespace.replace(/#$/, "")));
    const unique = [...new Set(manifests)];
    if (unique.length !== 1) return [];
    const manifest = unique[0];
    const concepts = definition.base ? [definition.base.ontologyVersionIri] : graph.iris(manifest, ARCH + "modelConcepts");
    const taxonomy = graph.iris(manifest, ARCH + "conceptClassification");
    return [...new Set(concepts.concat(taxonomy).filter((iri) => /^https?:\/\//.test(iri)).map((iri) => iri.split("#", 1)[0]))];
  }

  // ---------------------------------------------------------------- comparing documents (SD-23)

  /** cyrb53 with two seeds: a 106-bit digest of a string, the same in the browser and in Node, with nothing to await. */
  function digest(text) {
    const run = (seed) => {
      let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
      for (let i = 0; i < text.length; i++) {
        const ch = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
    };
    return `${run(1)}.${run(2)}`;
  }

  /** A term as N-Triples writes it; a blank node by `label`, a triple term with its parts (RDF 1.2). */
  function termText(t, label) {
    if (t.termType === "NamedNode") return `<${t.value}>`;
    if (t.termType === "BlankNode") return `_:${label(t.value)}`;
    if (t.termType === "Literal") {
      return JSON.stringify(t.value) + (t.language ? `@${t.language}${t.direction ? `--${t.direction}` : ""}` : `^^<${t.datatype.value}>`);
    }
    if (t.termType === "Quad") return `<<( ${termText(t.subject, label)} ${termText(t.predicate, label)} ${termText(t.object, label)} )>>`;
    return `?${t.value}`;
  }

  /**
   * A label for each blank node of one document from what it says: its predicates and objects, the blank nodes among
   * them by their own labels, so an RDF list's members count in their order. Blank nodes that say the same get the
   * same label, which compares documents without the names their blank nodes happened to get. That is exact for
   * blank nodes that form trees, as Turtle's brackets and lists write them; a cycle of blank nodes, which only
   * labelled blank nodes can make, is labelled from where it was entered. Iterative, so a long list needs no deep
   * call stack.
   */
  function blankLabels(quads) {
    const said = new Map();
    for (const q of quads) {
      if (q.subject.termType !== "BlankNode") continue;
      if (!said.has(q.subject.value)) said.set(q.subject.value, []);
      said.get(q.subject.value).push(q);
    }
    const blanksIn = (t, out) => {
      if (t.termType === "BlankNode") out.push(t.value);
      else if (t.termType === "Quad") { blanksIn(t.subject, out); blanksIn(t.object, out); }
      return out;
    };
    const labels = new Map();
    const entered = new Set();
    for (const start of said.keys()) {
      const stack = [start];
      while (stack.length) {
        const cur = stack[stack.length - 1];
        if (labels.has(cur)) { stack.pop(); continue; }
        if (!entered.has(cur)) {
          entered.add(cur);
          for (const q of said.get(cur)) for (const b of blanksIn(q.object, [])) if (said.has(b) && !labels.has(b) && !entered.has(b)) stack.push(b);
          continue;
        }
        const lines = said.get(cur).map((q) => `${termText(q.predicate)} ${termText(q.object, (b) => labels.get(b) || (said.has(b) ? "cycle" : "empty"))}`);
        labels.set(cur, digest(lines.sort().join("\n")));
        stack.pop();
      }
    }
    // A blank node that is only ever an object says nothing of its own.
    return (b) => labels.get(b) || "empty";
  }

  /**
   * The statements of some Turtle documents, each document's blank nodes labelled by what they say: canonical text ->
   * { count, quad }. A statement two documents both make counts twice; one a document makes twice counts once.
   */
  function statements(documents, prefixes) {
    const out = new Map();
    for (const doc of documents) {
      const quads = parseDocument(doc, prefixes);
      const label = blankLabels(quads);
      const seen = new Set();
      for (const q of quads) {
        const raw = termText(q.subject, (b) => b) + " " + termText(q.predicate) + " " + termText(q.object, (b) => b);
        if (seen.has(raw)) continue;
        seen.add(raw);
        const key = `${termText(q.subject, label)} ${termText(q.predicate)} ${termText(q.object, label)}`;
        const hit = out.get(key);
        if (hit) hit.count++;
        else out.set(key, { count: 1, quad: q });
      }
    }
    return out;
  }

  /** A statement for reading: IRIs by the documents' prefixes where they have one, blank nodes as []. */
  function readable(q, prefixes) {
    const known = Object.entries(Object.assign({}, core.STD_PREFIXES, prefixes)).sort((x, y) => y[1].length - x[1].length);
    const term = (t) => {
      if (t.termType === "BlankNode") return "[]";
      if (t.termType === "NamedNode") {
        const hit = known.find(([, ns]) => t.value.startsWith(ns) && /^[A-Za-z_][\w.-]*$/.test(t.value.slice(ns.length)));
        return hit ? `${hit[0]}:${t.value.slice(hit[1].length)}` : `<${t.value}>`;
      }
      if (t.termType === "Quad") return `<<( ${term(t.subject)} ${term(t.predicate)} ${term(t.object)} )>>`;
      return termText(t);
    };
    return `${term(q.subject)} ${term(q.predicate)} ${term(q.object)}`;
  }

  /**
   * Returns the statements of `from` that `to` lacks: how many, and up to `limit` of them to read, statements about a
   * named resource first. A statement that `from` has more often than `to` counts once for each time more.
   */
  function difference(from, to, prefixes, limit) {
    const lines = [];
    let count = 0;
    for (const [key, hit] of from) {
      const n = hit.count - ((to.get(key) || {}).count || 0);
      if (n <= 0) continue;
      count += n;
      lines.push([hit.quad.subject.termType === "BlankNode" ? 1 : 0, readable(hit.quad, prefixes)]);
    }
    lines.sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0));
    return { count, examples: lines.slice(0, limit).map((x) => x[1]) };
  }

  /** Removes the statements that `pick` chooses from `all`, and returns them in a map of their own. */
  function takeOut(all, pick) {
    const taken = new Map();
    for (const [key, hit] of all) {
      if (!pick(hit.quad)) continue;
      taken.set(key, hit);
      all.delete(key);
    }
    return taken;
  }

  /** Returns how many statements to list to read: `options.limit`, or 20 when the options do not give one. */
  function limitOf(options) {
    return options && options.limit !== undefined ? options.limit : 20;
  }

  /** Compares two sets of statements as compareDocuments() compares two sets of documents. */
  function compareStatements(left, right, prefixes, limit) {
    const missing = difference(left, right, prefixes, limit);
    const extra = difference(right, left, prefixes, limit);
    return { same: missing.count === 0 && extra.count === 0, missing, extra };
  }

  /**
   * Whether documents `b` state exactly what documents `a` do (SD-23): the same statements, a document's blank nodes
   * compared by what they say and lists in their order. `missing` counts the statements of `a` that `b` lacks and
   * `extra` those of `b` that `a` lacks, each with up to `options.limit` (20) of them to read, statements about a
   * named resource first. A document that does not parse throws, naming it.
   */
  function compareDocuments(a, b, options) {
    const prefixes = {};
    return compareStatements(statements(a, prefixes), statements(b, prefixes), prefixes, limitOf(options));
  }

  /**
   * Import documents and generate them again (SD-23): what importTurtle() gives, the generated Turtle documents as
   * `files`, and whether they state what the documents did. When `same` is false, editing the project and generating
   * it would drop the `missing` statements, which the project cannot hold (README, Starting points), or write the
   * `extra` ones.
   *
   * The comparison leaves out the descriptions that the studio writes in its own words (generator.ownDescriptions),
   * because another release may word them differently (SD-26). Generating replaces them with this release's wording.
   * `reworded` counts the documents' descriptions that generating replaces, with up to `options.limit` of them to
   * read, as the documents have them.
   */
  function roundTrip(documents, options) {
    const imported = importTurtle(documents, options);
    const files = generator.generate(imported.project).filter((f) => /\.ttl$/.test(f.name));
    const prefixes = {};
    const left = statements(documents, prefixes);
    const right = statements(files.map((f) => ({ name: f.name, text: f.content })), prefixes);
    const described = new Set(generator.ownDescriptions(imported.project));
    const own = (q) => q.predicate.value === DCT + "description" && q.subject.termType === "NamedNode" && described.has(q.subject.value);
    const leftOwn = takeOut(left, own);
    const rightOwn = takeOut(right, own);
    const limit = limitOf(options);
    const diff = compareStatements(left, right, prefixes, limit);
    const reworded = difference(leftOwn, rightOwn, prefixes, limit);
    return Object.assign(imported, { files, same: diff.same, missing: diff.missing, extra: diff.extra, reworded });
  }

  /** What each type of term is to a revision of a set: a type, a field, a viewpoint or a concept. */
  const TERM_KINDS = {
    [OWL + "Class"]: "type", [RDFS + "Class"]: "type",
    [OWL + "ObjectProperty"]: "field", [OWL + "DatatypeProperty"]: "field", [OWL + "AnnotationProperty"]: "field", [RDF + "Property"]: "field",
    [ARCH + "Viewpoint"]: "viewpoint",
    [SKOS + "Concept"]: "concept",
  };

  /**
   * The terms that a later revision of a set keeps, as the platform reads them when it publishes one (its guide, *Publish
   * a revision of a set*): each IRI under `namespace` that a document types as a class, a property, a viewpoint or a
   * SKOS concept, or that a form names as a field's path, with its kinds, sorted. Removing or renaming one is a new
   * language version, not a revision (SD-23).
   */
  function setTerms(documents, namespace) {
    const found = new Map();
    const add = (iri, kind) => { if (!found.has(iri)) found.set(iri, new Set()); found.get(iri).add(kind); };
    for (const doc of documents) {
      for (const q of parseDocument(doc)) {
        if (q.predicate.value === SH + "path" && q.object.termType === "NamedNode" && q.object.value.startsWith(namespace)) add(q.object.value, "field");
        if (q.predicate.value === RDF + "type" && q.subject.termType === "NamedNode" && q.subject.value.startsWith(namespace) &&
          q.object.termType === "NamedNode" && TERM_KINDS[q.object.value]) add(q.subject.value, TERM_KINDS[q.object.value]);
      }
    }
    const out = {};
    for (const iri of [...found.keys()].sort()) out[iri] = [...found.get(iri)].sort();
    return out;
  }

  function nsOf(iri) {
    const i = Math.max(iri.lastIndexOf("#"), iri.lastIndexOf("/"));
    return iri.slice(0, i + 1);
  }

  function localOf(iri) {
    const i = Math.max(iri.lastIndexOf("#"), iri.lastIndexOf("/"));
    return iri.slice(i + 1);
  }

  function localizedValues(g, subject, predicate) {
    return Object.fromEntries(g.objects(subject, predicate)
      .filter((o) => o.termType === "Literal")
      .map((o) => [o.language, o.value]));
  }

  function preferredLabels(g, subject, lang, fallback) {
    const primary = lang.toLowerCase();
    let labels = localizedValues(g, subject, SKOS + "prefLabel");
    if (!Object.keys(labels).length && fallback) labels = localizedValues(g, subject, fallback);
    const label = labels[primary] || "";
    delete labels[primary];
    return Object.keys(labels).length ? { label, labels } : { label };
  }

  // Authored node shapes end in -Form. The older generated relationship and attribute shapes all end in Shape.
  function formId(iri, shapeNs) {
    const suffix = "-Form";
    return iri.startsWith(shapeNs) && iri.endsWith(suffix) ? iri.slice(shapeNs.length, -suffix.length) : "";
  }

  function readForms(g, shapeNs, ref) {
    const groupPrefix = shapeNs + "FormGroup-";
    const groups = g.subjects(RDF + "type", SH + "PropertyGroup").filter((iri) => iri.startsWith(groupPrefix)).map((iri) => {
      const labels = localizedValues(g, iri, RDFS + "label");
      const order = g.text(iri, SH + "order");
      return {
        id: iri.slice(groupPrefix.length),
        ...(Object.keys(labels).length ? { labels } : {}),
        ...(order !== "" ? { order: Number(order) } : {}),
      };
    });
    const nodes = g.subjects(RDF + "type", SH + "NodeShape").filter((iri) => formId(iri, shapeNs)).map((iri) => {
      const fields = [];
      for (const property of g.objects(iri, SH + "property")) {
        const path = g.iris(property.value, SH + "path")[0];
        if (!path) continue;
        const field = { path: ref(path, "concept") };
        const names = localizedValues(g, property.value, SH + "name");
        if (Object.keys(names).length) field.names = names;
        const group = g.iris(property.value, SH + "group")[0];
        if (group && group.startsWith(groupPrefix)) field.group = group.slice(groupPrefix.length);
        const node = formId(g.iris(property.value, SH + "node")[0] || "", shapeNs);
        if (node) field.node = node;
        for (const key of ["datatype", "class"]) {
          const value = g.iris(property.value, SH + key)[0];
          if (value) field[key] = ref(value, "concept");
        }
        for (const key of ["order", "minCount", "maxCount"]) {
          const value = g.text(property.value, SH + key);
          if (value !== "") field[key] = Number(value);
        }
        fields.push(field);
      }
      return {
        id: formId(iri, shapeNs),
        targetClasses: g.iris(iri, SH + "targetClass").map((iri) => ref(iri, "concept")),
        fields,
      };
    });
    return groups.length || nodes.length ? { groups, nodes } : null;
  }

  /** Classes reachable downward from `rootIri` through rdfs:subClassOf. */
  function subclassesOf(g, rootIri) {
    const seen = new Set();
    const queue = [rootIri];
    while (queue.length) {
      const c = queue.shift();
      for (const sub of g.subjects(RDFS + "subClassOf", c)) {
        if (!seen.has(sub)) { seen.add(sub); queue.push(sub); }
      }
    }
    return seen;
  }

  /**
   * documents: [{name, text}] Turtle. Returns the project, import report and its observed base identity (A3).
   */
  function importTurtle(documents, options) {
    const opts = options || {};
    const lang = opts.lang || "en";
    const g = parseAll(documents);
    const report = [];

    // ---- which namespace is the language's own?
    const relClasses = subclassesOf(g, ARCH + "QualifiedRelationship");
    const elemClasses = subclassesOf(g, ARCH + "Element");
    for (const r of relClasses) elemClasses.delete(r);
    const manifests = [...new Set(g.subjects(RDF + "type", ARCH + "Metamodel"))];
    const tally = new Map();
    for (const c of [...elemClasses, ...relClasses]) tally.set(nsOf(c), (tally.get(nsOf(c)) || 0) + 1);
    let ns = opts.namespace || "";
    // An additions-only extension can specialize only classes from its base (SD-21).
    // Use its manifest and ontology to identify the namespace before following the class hierarchy.
    if (!ns && manifests.length === 1) {
      const concepts = g.iris(manifests[0], ARCH + "modelConcepts");
      if (concepts.length === 1) {
        const ontology = g.subjects(RDF + "type", OWL + "Ontology")
          .find(iri => iri.replace(/#$/, "") === concepts[0].replace(/#$/, ""));
        if (ontology) {
          ns = g.iris(ontology, VANN + "preferredNamespaceUri")[0] || g.text(ontology, VANN + "preferredNamespaceUri");
          if (!ns) ns = /[#/]$/.test(concepts[0]) ? concepts[0] : concepts[0] + "#";
        }
      }
    }
    if (!ns) {
      let best = 0;
      for (const [k, v] of tally) if (v > best && k !== ARCH) { best = v; ns = k; }
    }
    if (!ns) throw new Error("No element or relationship classes found: the documents declare no rdfs:subClassOf arch:Element or arch:QualifiedRelationship.");

    const ontologyIri = g.subjects(RDF + "type", OWL + "Ontology").find((o) => o === ns || o + "#" === ns || o === ns.replace(/#$/, "")) || ns;
    const prefixFromVann = g.text(ontologyIri, VANN + "preferredNamespacePrefix");
    const prefixFromDecl = Object.keys(g.prefixes).find((p) => g.prefixes[p] === ns);
    const prefix = opts.prefix || prefixFromVann || prefixFromDecl || "mm";
    const matchingManifests = manifests.filter((mm) => g.iris(mm, ARCH + "modelConcepts").some((o) => o === ns || o === ontologyIri));
    const ownManifest = matchingManifests[0];
    const manifest = ownManifest || (manifests.length === 1 ? manifests[0] : null);

    // ---- reference mapping: IRIs in our namespaces -> local ids, others -> CURIE
    const nsToPrefix = new Map();
    for (const [p, iri] of Object.entries(core.STD_PREFIXES)) nsToPrefix.set(iri, p);
    for (const [p, iri] of Object.entries(g.prefixes)) if (!nsToPrefix.has(iri)) nsToPrefix.set(iri, p);
    const usedImports = new Map();
    const pinnedImports = new Map();
    if (ownManifest) {
      const importedOntologies = new Set(g.iris(ontologyIri, OWL + "imports"));
      for (const requirement of g.objects(ownManifest, DCT + "requires")) {
        const id = requirement.value;
        const metamodelIri = g.iris(id, DCT + "isVersionOf")[0];
        const ontologyVersionIri = g.iris(id, DCT + "source")[0];
        const version = g.text(id, OWL + "versionInfo");
        const namespace = g.text(id, VANN + "preferredNamespaceUri");
        const importPrefix = g.text(id, VANN + "preferredNamespacePrefix");
        if (!metamodelIri || !ontologyVersionIri || !version || !namespace || !importPrefix) continue;
        const imp = { prefix: importPrefix, namespace, base: { metamodelIri, version, ontologyVersionIri } };
        const problem = core.basePinProblem(imp);
        if (problem) throw new Error(`Import ${imp.prefix}: ${problem}`);
        if (!importedOntologies.has(ontologyVersionIri) || importedOntologies.has(namespace)) {
          throw new Error(`Import ${imp.prefix}: the ontology must import ${ontologyVersionIri} in place of ${namespace}.`);
        }
        pinnedImports.set(importPrefix, imp);
        nsToPrefix.set(namespace, importPrefix);
      }
    }

    const project = core.emptyProject();
    const m = project.meta;
    const baseIri = ns.endsWith("onto#") ? ns.slice(0, -"onto#".length) : (ns.endsWith("#") ? ns.slice(0, -1) + "/" : ns);
    m.baseIri = baseIri;
    m.prefix = prefix;
    // The slug names the files, `<slug>-onto.ttl`, and the manifest names the ontology's file: the ontology's file
    // name gives it back, so the set is generated again as it was (SD-23). An address that ends in a version, as a
    // workspace's sets do, would give the version. Without such a file name, the base IRI's last part. Either can
    // have capital letters or underscores, which the checks refuse in a slug, so both are turned into a valid one.
    const ontologyFile = /(?:^|[\\/])([A-Za-z0-9][A-Za-z0-9._-]*)-onto\.ttl$/.exec(g.ontologyFiles.get(ontologyIri) || "");
    const setName = ontologyFile ? ontologyFile[1] : baseIri.replace(/\/$/, "").split("/").pop() || prefix;
    m.slug = setName.toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
    m.lang = lang;
    const own = core.namespaces(project);
    const ownNs = { concept: own[prefix], taxonomy: own[prefix + "tax"], viewpoint: own[prefix + "vp"], notation: own[prefix + "not"] };

    function ref(iri, scope) {
      if (ownNs[scope] && iri.startsWith(ownNs[scope]) && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(iri.slice(ownNs[scope].length))) {
        return iri.slice(ownNs[scope].length);
      }
      const n = nsOf(iri);
      const local = localOf(iri);
      let p = nsToPrefix.get(n);
      if (p === prefix && n !== ns) p = null; // never let a foreign namespace shadow ours
      if (p && core.LOCAL_NAME.test(local)) {
        if (!(p in core.STD_PREFIXES) && !(p in own)) usedImports.set(p, n);
        return `${p}:${local}`;
      }
      return iri;
    }

    // ---- ontology header
    const title = g.text(ontologyIri, DCT + "title", lang);
    m.title = title.replace(/^Linked\.Archi\s+/i, "").replace(/\s+Ontology$/i, "") || core.humanize(prefix);
    m.name = core.toLocalName(m.title) || "Metamodel";
    m.description = g.text(ontologyIri, DCT + "description", lang);
    m.creator = g.texts(ontologyIri, DCT + "creator", lang).join(", ");
    m.publisher = g.text(ontologyIri, DCT + "publisher", lang);
    m.created = g.text(ontologyIri, DCT + "created");
    m.modified = g.text(ontologyIri, DCT + "modified");
    m.status = g.text(ontologyIri, BIBO + "status") || "draft";
    m.version = g.text(ontologyIri, OWL + "versionInfo", lang) || m.version;
    m.languageVersion = m.version;
    m.scopeNote = g.texts(ontologyIri, SKOS + "scopeNote", lang).join("\n");
    m.historyNote = g.texts(ontologyIri, SKOS + "historyNote", lang).join("\n");
    m.changeNote = g.texts(ontologyIri, SKOS + "changeNote", lang).join("\n");
    const prior = g.iris(ontologyIri, OWL + "priorVersion")[0];
    if (prior) m.priorVersion = prior;
    const license = g.iris(ontologyIri, DCT + "license")[0] || g.text(ontologyIri, DCT + "license");
    if (license) m.license = license;

    const inNs = (iri) => iri.startsWith(ns) && core.LOCAL_NAME.test(iri.slice(ns.length));

    // Element types that specialize only an external class (cp:Microservice ⊑ am4:ApplicationComponent)
    // do not reach arch:Element unless that language is loaded too: every other owl:Class in
    // the language namespace is an element type.
    for (const c of g.subjects(RDF + "type", OWL + "Class")) {
      if (!inNs(c)) continue;
      if (g.iris(c, ARCH + "unqualifiedForm").length) {
        relClasses.add(c);
        elemClasses.delete(c);
      }
      if (!relClasses.has(c)) elemClasses.add(c);
    }

    // ---- elements
    const elementIris = [...elemClasses].filter(inNs).sort();
    for (const iri of elementIris) {
      const parents = g.iris(iri, RDFS + "subClassOf").map((p) => ref(p, "concept"));
      project.elements.push({
        id: iri.slice(ns.length),
        ...preferredLabels(g, iri, lang, RDFS + "label"),
        altLabels: g.texts(iri, SKOS + "altLabel", lang),
        definition: g.text(iri, SKOS + "definition", lang) || g.text(iri, RDFS + "comment", lang),
        scopeNote: g.text(iri, SKOS + "scopeNote", lang),
        example: g.text(iri, SKOS + "example", lang),
        changeNote: g.texts(iri, SKOS + "changeNote", lang).join("\n"),
        parents: parents.length === 1 && parents[0] === "arch:Element" ? [] : parents,
        abstract: g.objects(iri, ARCH + "isAbstractClass").some((o) => o.value === "true" || o.value === "1"),
        categories: [],
        notation: {},
      });
    }

    // ---- relationships
    const relIris = [...relClasses].filter(inNs).sort();
    for (const iri of relIris) {
      const pred = g.iris(iri, ARCH + "unqualifiedForm")[0] || "";
      const parentIri = g.iris(iri, RDFS + "subClassOf").find((p) => p !== ARCH + "QualifiedRelationship");
      const predLocal = pred && inNs(pred) ? pred.slice(ns.length) : "";
      project.relationships.push({
        id: iri.slice(ns.length),
        label: g.text(iri, SKOS + "prefLabel", lang) || g.text(iri, RDFS + "label", lang),
        predicate: predLocal || core.suggestPredicate(iri.slice(ns.length)),
        predicateLabel: pred ? g.text(pred, SKOS + "prefLabel", lang) : "",
        predicateDefinition: pred ? g.text(pred, SKOS + "definition", lang) : "",
        notation: g.text(iri, SKOS + "notation"),
        parent: parentIri ? ref(parentIri, "concept") : "",
        definition: g.text(iri, SKOS + "definition", lang) || (pred ? g.text(pred, SKOS + "definition", lang) : ""),
        scopeNote: g.text(iri, SKOS + "scopeNote", lang),
        changeNote: g.texts(iri, SKOS + "changeNote", lang).join("\n"),
        domain: pred ? g.iris(pred, ARCH + "domainIncludes").map((x) => ref(x, "concept")).filter((x) => x !== "arch:Element") : [],
        range: pred ? g.iris(pred, ARCH + "rangeIncludes").map((x) => ref(x, "concept")).filter((x) => x !== "arch:Element") : [],
        categories: [],
        style: {},
      });
      if (pred && !predLocal) report.push(`Relationship ${iri.slice(ns.length)}: unqualified form ${pred} is outside ${ns}; a local predicate was suggested.`);
    }
    // ---- attributes (owl:DatatypeProperty in the language namespace)
    for (const iri of g.subjects(RDF + "type", OWL + "DatatypeProperty").filter(inNs).sort()) {
      const range = g.iris(iri, RDFS + "range")[0];
      project.attributes.push({
        id: iri.slice(ns.length),
        label: g.text(iri, SKOS + "prefLabel", lang) || g.text(iri, RDFS + "label", lang),
        definition: g.text(iri, SKOS + "definition", lang) || g.text(iri, RDFS + "comment", lang),
        domain: g.iris(iri, RDFS + "domain").concat(g.iris(iri, ARCH + "domainIncludes")).map((x) => ref(x, "concept")).filter((x) => x !== "arch:Element"),
        datatype: range ? ref(range, "concept") : "xsd:string",
        values: [],
        required: false,
        multiple: false,
        deprecated: g.objects(iri, OWL + "deprecated").some((o) => o.value === "true"),
      });
    }

    const relIds = new Set(project.relationships.map((r) => r.id));
    const elemIds = new Set(project.elements.map((e) => e.id));

    // ---- rules from SHACL: relationship shapes (sh:targetClass Rel ; sh:or ( [sh:and (src tgt)] ... ))
    let ruleCount = 0;
    for (const shape of g.subjects(RDF + "type", SH + "NodeShape")) {
      for (const target of g.iris(shape, SH + "targetClass")) {
        const relId = inNs(target) ? target.slice(ns.length) : null;
        if (!relId || !relIds.has(relId)) continue;
        for (const alt of g.objects(shape, SH + "or").flatMap((h) => g.list(h))) {
          const parts = g.objects(alt.value, SH + "and").flatMap((h) => g.list(h));
          let sources = [], targets = [];
          for (const part of parts) {
            for (const prop of g.objects(part.value, SH + "property")) {
              const path = g.iris(prop.value, SH + "path")[0];
              const classes = g.iris(prop.value, SH + "class")
                .concat(g.objects(prop.value, SH + "or").flatMap((h) => g.list(h)).flatMap((o) => g.iris(o.value, SH + "class")));
              if (path === ARCH + "source") sources = sources.concat(classes);
              if (path === ARCH + "target") targets = targets.concat(classes);
            }
          }
          for (const s of sources) for (const t of targets) {
            core.setRule(project, relId, ref(s, "concept"), ref(t, "concept"), true);
            ruleCount++;
          }
        }
      }
    }

    // ---- attribute constraints from SHACL property shapes on the attribute's path
    const shapeNs = own[prefix + "sh"];
    const attrById = new Map(project.attributes.map((a) => [a.id, a]));
    for (const shape of g.subjects(RDF + "type", SH + "NodeShape")) {
      if (formId(shape, shapeNs)) continue;
      for (const prop of g.objects(shape, SH + "property")) {
        const path = g.iris(prop.value, SH + "path")[0];
        const a = path && inNs(path) ? attrById.get(path.slice(ns.length)) : null;
        if (!a) continue;
        const max = g.text(prop.value, SH + "maxCount"), min = g.text(prop.value, SH + "minCount");
        a.multiple = max === "";
        a.required = min !== "" && Number(min) > 0;
        const values = g.objects(prop.value, SH + "in").flatMap((h) => g.list(h)).map((o) => o.value);
        if (values.length) a.values = values;
      }
    }

    const forms = readForms(g, shapeNs, ref);
    if (forms) project.forms = forms;

    // ---- notation (SReq 7.2–7.3, SD-2, SD-3): core-vis terms, own shapes, and the studio's earlier terms
    const sets = g.subjects(RDF + "type", VIS + "NotationSet");
    const notationSet = (manifest && g.iris(manifest, ARCH + "notationSet")[0])
      || sets.find((s) => s.startsWith(ownNs.notation)) || (sets.length === 1 ? sets[0] : null);
    if (notationSet && notationSet.startsWith(ownNs.notation) && core.LOCAL_NAME.test(notationSet.slice(ownNs.notation.length))) {
      m.notationSetName = notationSet.slice(ownNs.notation.length);
    }
    const undeclaredShapes = new Set();
    const ownShape = (iri) => {
      const outline = g.text(iri, VIS + "outlinePath");
      const fallback = core.SHAPE_NAMES[localOf(g.iris(iri, VIS + "fallbackShape")[0] || "")] || "";
      if (!outline) {
        if (!fallback) undeclaredShapes.add(iri);
        return fallback;
      }
      const id = localOf(iri);
      if (!core.LOCAL_NAME.test(id)) { undeclaredShapes.add(iri); return fallback; }
      if (!project.shapes.some((s) => s.id === id)) {
        project.shapes.push({
          id, label: g.text(iri, SKOS + "prefLabel", lang), definition: g.text(iri, SKOS + "definition", lang),
          fallback: fallback || "rectangle", variables: g.text(iri, VIS + "shapeVariables"), outline,
          detail: g.text(iri, VIS + "detailPath"), contentBox: g.text(iri, VIS + "contentBox"), labelBox: g.text(iri, VIS + "labelBox"),
        });
      }
      return id;
    };
    const shapeName = (iri) => (iri.startsWith(VIS) ? core.SHAPE_NAMES[iri.slice(VIS.length)] || "" : ownShape(iri));
    const namedIn = (term, names) => (term && term.termType === "NamedNode" ? names[localOf(term.value)] || "" : "");

    for (const vn of g.subjects(RDF + "type", VIS + "VisualNotation")) {
      const inSets = g.iris(vn, VIS + "inNotationSet");
      if (notationSet && inSets.length && !inSets.includes(notationSet)) continue;
      const target = g.iris(vn, VIS + "notationFor")[0];
      if (!target || !inNs(target)) continue;
      const id = target.slice(ns.length);
      // A value on the default style wins over one on the descriptor, as the kernel reads them.
      const styles = g.objects(vn, VIS + "defaultStyle").map((o) => o.value);
      const read = (prop) => {
        for (const s of styles) { const o = g.objects(s, VIS + prop)[0]; if (o) return o; }
        return g.objects(vn, VIS + prop)[0];
      };
      const literal = (prop) => { const o = read(prop); return o && o.termType === "Literal" ? o.value : ""; };
      const e = project.elements.find((x) => x.id === id);
      const r = project.relationships.find((x) => x.id === id);
      if (e) {
        const n = {};
        for (const [k, p] of [["fill", "fillColor"], ["stroke", "lineColor"], ["font", "fontColor"]]) if (literal(p)) n[k] = literal(p);
        const shape = read("shapeType");
        const legacy = g.text(vn, VIS + "shape");
        if (shape && shape.termType === "NamedNode") { const name = shapeName(shape.value); if (name) n.shape = name; }
        else if (core.SHAPES.includes(legacy)) n.shape = legacy;
        e.notation = n;
      } else if (r) {
        const s = {};
        const line = read("lineStyle");
        const lineName = line && line.termType === "Literal" ? (core.LINE_STYLES.includes(line.value) ? line.value : "") : namedIn(line, core.LINE_STYLE_NAMES);
        if (lineName) s.line = lineName;
        const source = namedIn(read("sourceDecor"), core.DECORATION_NAMES);
        if (source) s.source = source;
        const targetEnd = namedIn(read("targetDecor"), core.DECORATION_NAMES) || (core.DECORATIONS.includes(g.text(vn, VIS + "arrowHead")) ? g.text(vn, VIS + "arrowHead") : "");
        if (targetEnd) s.target = targetEnd;
        if (literal("lineColor")) s.stroke = literal("lineColor");
        r.style = s;
      }
    }
    // An own shape no element uses is the project's too.
    for (const iri of g.subjects(RDF + "type", VIS + "ShapeType")) if (iri.startsWith(ownNs.notation)) ownShape(iri);
    for (const iri of undeclaredShapes) report.push(`Shape ${iri} is not declared in the documents: its elements are drawn as rectangles.`);

    // ---- external concepts referenced by rules (so they show up in the matrix)
    const ext = new Set();
    for (const list of Object.values(project.rules)) for (const k of list) for (const x of core.splitPair(k)) if (!elemIds.has(x)) ext.add(x);
    for (const x of ext) if (x !== "arch:Element" && core.isCurie(x)) project.externalConcepts.push({ ref: x, label: x, kind: "element", parents: [] });

    // ---- taxonomy
    const schemes = g.subjects(RDF + "type", SKOS + "ConceptScheme");
    const viewpointIris = new Set(g.subjects(RDF + "type", ARCH + "Viewpoint"));
    const catalogSchemes = new Set();
    for (const v of viewpointIris) for (const s of g.iris(v, SKOS + "inScheme")) catalogSchemes.add(s);
    const taxScheme = schemes.find((s) => s === ownNs.taxonomy) || schemes.find((s) => !catalogSchemes.has(s) && g.subjects(SKOS + "inScheme", s).some((c) => g.iris(c, SKOS + "narrower").some((n) => elemIds.has(ref(n, "concept")) || relIds.has(ref(n, "concept")))));
    if (taxScheme) {
      project.taxonomy.label = g.text(taxScheme, SKOS + "prefLabel", lang);
      const concepts = g.subjects(SKOS + "inScheme", taxScheme).filter((c) => g.types(c).includes(SKOS + "Concept"));
      const catIds = new Map();
      for (const c of concepts) catIds.set(c, ref(c, "taxonomy"));
      // The element type a category stands for (SReq 4.6, SD-17): its rdfs:seeAlso to an element type, of this
      // language or of one its ontology imports. Other links stay out: ArchiMate 4.0's from two relationship
      // categories to its strength collections, and links to documents.
      const importedNs = new Set(g.iris(ontologyIri, OWL + "imports").map((x) => (/[#/]$/.test(x) ? x : x + "#")));
      const isClass = (iri) => g.types(iri).includes(OWL + "Class") || g.iris(iri, RDFS + "subClassOf").length > 0 || g.subjects(RDFS + "subClassOf", iri).length > 0;
      const standsForOf = (c) => {
        for (const o of g.iris(c, RDFS + "seeAlso")) {
          if (relClasses.has(o)) continue;
          if (inNs(o)) { if (elemIds.has(o.slice(ns.length))) return o.slice(ns.length); continue; }
          if (importedNs.has(nsOf(o)) || isClass(o)) { const r = ref(o, "concept"); if (core.isCurie(r)) return r; }
        }
        return "";
      };
      for (const c of concepts) {
        const id = catIds.get(c);
        const broader = g.iris(c, SKOS + "broader").find((b) => catIds.has(b)) ||
          concepts.find((other) => g.has(other, SKOS + "narrower", c));
        project.taxonomy.categories.push({
          id: core.LOCAL_NAME.test(id) ? id : core.toLocalName(localOf(c)),
          ...preferredLabels(g, c, lang),
          definition: g.text(c, SKOS + "definition", lang),
          parent: broader ? catIds.get(broader) : "",
          standsFor: standsForOf(c),
          categoryOrder: [],
          memberOrder: [],
          orderLabel: "",
        });
        for (const n of g.iris(c, SKOS + "narrower")) {
          const r = ref(n, "concept");
          const item = project.elements.find((e) => e.id === r) || project.relationships.find((x) => x.id === r);
          if (item && !item.categories.includes(id)) item.categories.push(id);
        }
      }
      // ---- orders (SReq 4.4, 7.2, SD-14): the thesaurus array under a category, the first that lists any, as the
      // kernel reads it. Its sub-categories and its members are kept apart, each in their order.
      for (const c of concepts) {
        const cat = project.taxonomy.categories.find((x) => x.id === catIds.get(c));
        if (!cat) continue;
        for (const array of g.subjects(ISO_THES + "superOrdinate", c)) {
          const list = g.objects(array, SKOS + "memberList").flatMap((h) => g.list(h)).filter((o) => o.termType === "NamedNode");
          if (!list.length) continue;
          for (const o of list) {
            if (catIds.has(o.value)) cat.categoryOrder.push(catIds.get(o.value));
            else cat.memberOrder.push(ref(o.value, "concept"));
          }
          cat.orderLabel = g.text(array, SKOS + "prefLabel", lang);
          if (ref(array, "taxonomy") !== core.orderName(cat.id)) report.push(`The order of category ${cat.id}, ${array}, is written as ${core.orderName(cat.id)}.`);
          break;
        }
      }
    }
    // ---- proposal orders (SReq 7.2–7.3, SD-4): those the manifest names; earlier studio output typed its one
    // arch:RelationshipProposalOrder instead, a class core 0.6.0 no longer has.
    const named = manifest ? g.iris(manifest, ARCH + "relationshipProposalOrder") : [];
    for (const order of named.length ? named : g.subjects(RDF + "type", ARCH + "RelationshipProposalOrder")) {
      const id = ref(order, "taxonomy");
      if (!core.LOCAL_NAME.test(id)) { report.push(`Proposal order ${order} is outside ${ownNs.taxonomy}: it was left out.`); continue; }
      const members = g.objects(order, SKOS + "memberList").flatMap((h) => g.list(h)).map((o) => ref(o.value, "concept"));
      const kept = members.filter((x) => relIds.has(x));
      if (kept.length < members.length) report.push(`Proposal order ${id}: ${members.length - kept.length} member(s) are not relationship types of ${ns} and were left out.`);
      project.proposalOrders.push({
        id,
        label: g.text(order, SKOS + "prefLabel", lang),
        definition: g.text(order, SKOS + "definition", lang),
        scopeNote: g.text(order, SKOS + "scopeNote", lang),
        members: kept,
        domain: g.iris(order, ARCH + "domainIncludes").map((x) => ref(x, "concept")),
        range: g.iris(order, ARCH + "rangeIncludes").map((x) => ref(x, "concept")),
      });
    }

    // ---- the palette grouping and the diagram group order (SReq 4.5, 7.2): ordered collections of categories
    // the manifest names. Each keeps its own name, label and notes.
    for (const [prop, key] of [["paletteGrouping", "paletteGrouping"], ["diagramGroupOrder", "diagramGroupOrder"]]) {
      const iri = manifest ? g.iris(manifest, ARCH + prop)[0] : null;
      if (!iri) continue;
      const id = ref(iri, "taxonomy");
      if (!core.LOCAL_NAME.test(id)) { report.push(`The ${prop} ${iri} is outside ${ownNs.taxonomy}: it was left out.`); continue; }
      const target = project.taxonomy[key];
      target.id = id;
      target.label = g.text(iri, SKOS + "prefLabel", lang);
      target.definition = g.text(iri, SKOS + "definition", lang);
      if ("scopeNote" in target) target.scopeNote = g.text(iri, SKOS + "scopeNote", lang);
      target.members = g.objects(iri, SKOS + "memberList").flatMap((h) => g.list(h)).filter((o) => o.termType === "NamedNode").map((o) => ref(o.value, "taxonomy"));
    }

    // ---- viewpoints
    const vref = (iri) => ref(iri, "viewpoint");
    const vpConcepts = new Set();
    for (const catalog of catalogSchemes) for (const c of g.subjects(SKOS + "inScheme", catalog)) if (!viewpointIris.has(c)) vpConcepts.add(c);
    for (const c of [...vpConcepts].sort()) {
      const broader = g.iris(c, SKOS + "broader").find((b) => vpConcepts.has(b));
      project.viewpointCategories.push({
        id: vref(c), label: g.text(c, SKOS + "prefLabel", lang), definition: g.text(c, SKOS + "definition", lang),
        parent: broader ? vref(broader) : "",
      });
    }
    const typed = (t) => g.subjects(RDF + "type", ARCH + t).sort();
    const isLocalVp = (iri) => iri.startsWith(ownNs.viewpoint);
    for (const [type, list] of [["Purpose", project.purposes], ["Concern", project.concerns], ["Stakeholder", project.stakeholders]]) {
      for (const iri of typed(type).filter(isLocalVp)) {
        const item = { id: vref(iri), label: g.text(iri, SKOS + "prefLabel", lang), definition: g.text(iri, SKOS + "definition", lang) };
        if (type === "Stakeholder") item.concerns = g.iris(iri, ARCH + "stakeholderHasConcern").map(vref);
        list.push(item);
      }
    }
    for (const iri of [...viewpointIris].sort()) {
      project.viewpoints.push({
        id: vref(iri),
        label: g.text(iri, SKOS + "prefLabel", lang),
        definition: g.text(iri, SKOS + "definition", lang),
        concepts: g.iris(iri, ARCH + "includesConcept").map((c) => ref(c, "concept")),
        stakeholders: g.iris(iri, ARCH + "targetsStakeholder").map(vref),
        concerns: g.iris(iri, ARCH + "viewpointFramesConcern").map(vref),
        purposes: g.iris(iri, ARCH + "viewpointHasPurpose").map(vref),
        viewTypes: g.iris(iri, ARCH + "viewType").filter((t) => t.startsWith(ARCH)).map((t) => t.slice(ARCH.length)),
        categories: g.iris(iri, SKOS + "broader").filter((b) => vpConcepts.has(b)).map(vref),
      });
    }

    // ---- manifest
    if (manifest) {
      m.name = core.LOCAL_NAME.test(localOf(manifest)) ? localOf(manifest) : m.name;
      const label = g.text(manifest, SKOS + "prefLabel", lang);
      if (label) m.title = label.replace(/\s+Metamodel$/i, "");
      m.languageVersion = g.text(manifest, OWL + "versionInfo", lang) || m.languageVersion;
      m.manifestStakeholders = g.iris(manifest, ARCH + "metamodelIdentifiesStakeholder").map((x) => (x.startsWith(ARCHVP) ? x.slice(ARCHVP.length) : x));
      m.manifestConcerns = g.iris(manifest, ARCH + "metamodelIdentifiesConsideration").map((x) => (x.startsWith(ARCHVP) ? x.slice(ARCHVP.length) : x));
      const fw = g.iris(manifest, ARCH + "basedOnFramework")[0];
      if (fw) m.frameworkLabel = g.text(fw, SKOS + "prefLabel", lang);
    }

    // The default name needs no saying (SD-10).
    if (m.notationSetName === `${m.name}StandardNotation`) m.notationSetName = "";
    m.imports = [...usedImports].filter(([p]) => p !== prefix && !pinnedImports.has(p))
      .map(([p, n]) => ({ prefix: p, namespace: n })).concat([...pinnedImports.values()]);
    // The documents the language's own manifest names (SReq 1.4), so that a set made without one is generated again
    // without it (SD-23); with no such manifest, all of them.
    const ships = (property) => !ownManifest || g.iris(ownManifest, ARCH + property).length > 0;
    m.assets = {
      shapes: ships("formalRules"),
      taxonomy: ships("conceptClassification"),
      viewpoints: ships("architectureViewpoints"),
      notation: ships("notationSet"),
    };

    report.unshift(
      `Namespace ${ns} (prefix ${prefix}).`,
      `${project.elements.length} element types (${project.elements.filter((e) => e.abstract).length} abstract), ${project.relationships.length} relationship types, ${project.attributes.length} attributes.`,
      `${ruleCount} relationship rules from SHACL shapes.`,
      `${project.taxonomy.categories.length} taxonomy categories, ${project.taxonomy.categories.filter((c) => c.categoryOrder.length || c.memberOrder.length).length} of them ordered, ${project.taxonomy.categories.filter((c) => c.standsFor).length} standing for a type, ${project.proposalOrders.length} proposal orders, ${project.viewpoints.length} viewpoints in ${project.viewpointCategories.length} categories, ${project.stakeholders.length} stakeholders, ${project.concerns.length} concerns, ${project.purposes.length} purposes.`,
      `Palette grouping: ${project.taxonomy.paletteGrouping.members.join(", ") || "none"}. Diagram group order: ${project.taxonomy.diagramGroupOrder.members.join(", ") || "none"}.`,
      `Notation: ${project.elements.filter((e) => e.notation && Object.keys(e.notation).length).length} element and ${project.relationships.filter((r) => r.style && Object.keys(r.style).length).length} relationship descriptors, ${project.shapes.length} own shapes.`,
    );
    const ontologyVersions = [...new Set(g.iris(ontologyIri, OWL + "versionIRI"))];
    const manifestVersions = [...new Set(g.objects(ownManifest, OWL + "versionInfo")
      .filter((o) => o.termType === "Literal").map((o) => o.value))];
    const identity = matchingManifests.length === 1 && manifestVersions.length === 1 && ontologyVersions.length === 1
      ? { metamodelIri: ownManifest, version: manifestVersions[0], ontologyVersionIri: ontologyVersions[0] }
      : null;
    return { project: core.normalize(project), report, identity };
  }

  return { importTurtle, baseDocumentIris, compareDocuments, roundTrip, setTerms, parseAll, N3 };
});
