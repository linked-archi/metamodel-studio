# Design

Pack the existing engine modules through a TypeScript entry in `packages/engine`. The Studio page and command
line continue to use those same modules. The engine package resolves the importer to the consumer's pinned N3.

The browser derives a base pin from a known template or imported manifest and ontology. Form controls edit the
existing project `forms` object, which the generator writes as SHACL. Check the generated assets through the
kernel and compare the browsers' results on the pinned extension.
