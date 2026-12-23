// The package types the shared project interfaces. The page and CLI use these same JS modules (PD-16).
declare const require: (id: string) => unknown;

export interface BasePin {
  metamodelIri: string;
  version: string;
  ontologyVersionIri: string;
}

export interface StudioImport {
  prefix: string;
  namespace: string;
  base?: BasePin;
}

export interface StudioLabels {
  [language: string]: string;
}

export interface StudioElement {
  id: string;
  label?: string;
  labels?: StudioLabels;
  definition?: string;
  parents?: string[];
  abstract?: boolean;
  categories?: string[];
  notation?: Record<string, unknown>;
}

export interface StudioFormField {
  path: string;
  names?: StudioLabels;
  group?: string;
  order?: number;
  datatype?: string;
  class?: string;
  node?: string;
  minCount?: number;
  maxCount?: number;
}

export interface StudioForms {
  groups: {id: string; labels?: StudioLabels; order?: number}[];
  nodes: {id: string; targetClasses: string[]; fields: StudioFormField[]}[];
}

export interface StudioProject {
  format: string;
  meta: {
    name: string;
    title: string;
    slug: string;
    prefix: string;
    baseIri: string;
    version: string;
    languageVersion: string;
    lang: string;
    imports: StudioImport[];
    assets: Record<'shapes' | 'taxonomy' | 'viewpoints' | 'notation', boolean>;
    [key: string]: unknown;
  };
  elements: StudioElement[];
  relationships: {id: string; [key: string]: unknown}[];
  forms?: StudioForms;
  [key: string]: unknown;
}

export interface BaseCandidate {
  namespace: string;
  project: StudioProject;
  identity?: BasePin | null;
  bundled?: boolean;
}

export interface ResolvedBase {
  prefix: string;
  namespace: string;
  title: string;
  project: StudioProject;
  bundled: boolean;
}

export interface StudioDocument {
  name: string;
  content: string;
  kind: 'onto' | 'shapes' | 'taxonomy' | 'viewpoints' | 'notation' | 'manifest' | 'readme' | 'project';
}

export interface StudioInputDocument {
  text: string;
  name?: string;
  baseIRI?: string;
}

export interface StudioFinding {
  level: 'error' | 'warning' | 'info';
  tab: string;
  id: string;
  message: string;
}

/** Statements one side has and the other lacks: how many, and up to `limit` of them to read (SD-23). */
export interface StudioDifference {
  count: number;
  examples: string[];
}

/** Whether two sets of documents state exactly the same (SD-23). */
export interface StudioComparison {
  same: boolean;
  missing: StudioDifference;
  extra: StudioDifference;
}

/** What a later revision of a set keeps of each term under its address (SD-23). */
export type StudioTermKind = 'type' | 'field' | 'viewpoint' | 'concept';

export const core = require('./js/core.js') as {
  emptyProject(): StudioProject;
  normalize(project: unknown): StudioProject;
  toLocalName(text: string, lowerFirst?: boolean): string;
  namespaces(project: StudioProject): Record<string, string>;
  conceptNamespace(project: StudioProject): string;
  baseIdentity(project: StudioProject): BasePin;
  basePinProblem(definition: StudioImport): string;
  basesFor(project: StudioProject, candidates: readonly BaseCandidate[]): ResolvedBase[];
  withBases(project: StudioProject, bases: readonly ResolvedBase[]): StudioProject;
};

export const generator = require('./js/generator.js') as {
  generate(project: StudioProject): StudioDocument[];
};

export const importer = require('./js/importer.js') as {
  baseDocumentIris(document: StudioInputDocument, definition: StudioImport): string[];
  importTurtle(documents: readonly StudioInputDocument[], options?: {lang?: string; namespace?: string; prefix?: string}): {
    project: StudioProject;
    report: string[];
    identity: BasePin | null;
  };
  compareDocuments(a: readonly StudioInputDocument[], b: readonly StudioInputDocument[], options?: {limit?: number}): StudioComparison;
  roundTrip(documents: readonly StudioInputDocument[], options?: {lang?: string; namespace?: string; prefix?: string; limit?: number}): StudioComparison & {
    project: StudioProject;
    report: string[];
    identity: BasePin | null;
    files: StudioDocument[];
    /**
     * The descriptions the studio writes in its own words that generating replaces, as the documents have them. The
     * comparison leaves them out, because another release may word them differently (SD-26).
     */
    reworded: StudioDifference;
  };
  setTerms(documents: readonly StudioInputDocument[], namespace: string): Record<string, StudioTermKind[]>;
};

export const lint = require('./js/lint.js') as {
  lint(project: StudioProject, options?: {bases?: readonly ResolvedBase[]; candidates?: readonly BaseCandidate[]}): StudioFinding[];
};
