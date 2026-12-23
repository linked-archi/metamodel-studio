/*
 * A program that uses the engine package as an application does. engine.test.js, beside it, installs the package in
 * an empty project, compiles this file there against the package's declarations (strict, NodeNext) and runs it
 * (SD-27). It does not compile here: this repository does not install the package it builds.
 */
import {
  core,
  generator,
  importer,
  lint,
  type StudioComparison,
  type StudioDocument,
  type StudioInputDocument,
  type StudioProject,
  type StudioTermKind,
} from '@linked.archi/metamodel-engine';

function check(passed: boolean, what: string): void {
  if (!passed) throw new Error(`The engine package fails a check: ${what}`);
}

// An element type added as a program adds one, then normalized again, which gives it the fields it leaves out.
const draft: StudioProject = core.normalize(core.emptyProject());
draft.elements.push({ id: 'Service', label: 'Service', definition: 'A service that a team runs.' });
const project: StudioProject = core.normalize(draft);

const files: StudioDocument[] = generator.generate(project);
const documents: StudioInputDocument[] = files
  .filter((file) => file.name.endsWith('.ttl'))
  .map((file) => ({ name: file.name, text: file.content }));
check(documents.length > 0, 'it generates Turtle documents');

const back = importer.roundTrip(documents);
check(back.same && back.reworded.count === 0, 'its own documents round-trip unchanged');
const again: StudioInputDocument[] = back.files.map((file) => ({ name: file.name, text: file.content }));
const comparison: StudioComparison = importer.compareDocuments(documents, again);
check(comparison.same, 'compareDocuments finds the round trip the same');

const namespace = core.conceptNamespace(project);
const terms: Record<string, StudioTermKind[]> = importer.setTerms(documents, namespace);
check((terms[`${namespace}Service`] || []).includes('type'), 'setTerms lists the element type');

const errors = lint.lint(project).filter((finding) => finding.level === 'error');
check(errors.length === 0, `lint finds no errors, but it finds: ${errors.map((finding) => finding.message).join('; ')}`);

console.log(`The engine package generated ${files.length} files, round-tripped them unchanged and found no lint errors.`);
