/**
 * The Metamodel Studio in a host's page: the messages between the studio's page, opened as `index.html?host` in a
 * frame, and the page that frames it, its host. Protocol 1 (SReq 14, SD-23 in the studio's specification).
 *
 * The host serves the studio's page on its own origin, waits for the frame's `load` event, then posts one
 * `StudioHostOpen` to the frame's window with the frame's origin as the target, transferring one port of a
 * `MessageChannel`. The page takes that one message only from the window that frames it, on its own origin, and
 * ignores every other. Everything after it goes over the port: the page sends `StudioHostReply` messages, the host
 * sends `StudioHostRequest` messages. The page keeps nothing in the browser and loads nothing over the network.
 *
 *     import type { StudioHostOpen, StudioHostReply } from '@linked.archi/metamodel-studio/host';
 */

/** A Turtle document: its file name, its text, and the IRI to resolve relative IRIs against when it has any. */
export interface StudioHostDocument {
  name: string;
  text: string;
  baseIRI?: string;
}

/** The one message the host posts to the frame's window. */
export interface StudioHostOpen {
  type: 'metamodel-studio:open';
  protocol: 1;
  /**
   * The address the host's sets are under, ending in `/`. A new extension is made at
   * `<address><extension>/<language version>/`, its extension named by the project's file slug.
   */
  address: string;
  /** The language the extension extends: its metamodel manifest and the ontology and taxonomy the manifest names. */
  base: StudioHostDocument[];
  /** To edit a set's next revision: the latest revision's number and documents. Without it, a new extension. */
  revision?: {number: number; documents: StudioHostDocument[]};
  /** Files the page handed back before, to go on from: opened in place of the revision's, which the checks still compare with. */
  draft?: StudioHostDocument[];
  /** The addresses of the host's sets, `<address><extension>/<language version>/`: a new extension is not put at one. */
  published?: string[];
  theme?: 'light' | 'dark';
}

/** Asks for the files: the page answers `files`, or `blocked` with what stops it. */
export type StudioHostRequest = {type: 'collect'};

/** Why the page cannot open what it was given, or what stops it handing the files over. */
export type StudioHostProblemKind =
  // Opening
  | 'protocol' // another protocol than the page speaks
  | 'address' // the address is not an http(s) IRI ending in `/`, or the documents are not under it
  | 'base' // no base, or no manifest with its version and the ontology it names
  | 'documents' // a document does not parse, or does not import
  | 'lossy' // importing the revision and generating it again would not state what it does, the studio's own descriptions aside
  | 'waiting' // asked for files before anything was opened
  // Handing the files over
  | 'extension' // the file slug, a new extension's name in its address, is not 1 to 63 of a-z, 0-9 and -
  | 'taken' // a new extension's address has a set already
  | 'language-version' // not a version segment, or a revision's changed
  | 'metamodel' // a revision's metamodel renamed
  | 'unchanged' // a revision's documents, byte for byte
  | 'version' // documents changed under the version the revision published, or not a version segment
  | 'terms' // a type, field, viewpoint or concept of the revision no longer defined
  | 'checks' // errors in the studio's Checks
  | 'generate'; // the documents cannot be generated

export interface StudioHostProblem {
  kind: StudioHostProblemKind;
  /** In English: for a log, or when the host has no text of its own for `kind`. */
  message: string;
  /** `lossy`: the statements importing and generating would drop, and those it would add, with some to read. */
  missing?: {count: number; examples: string[]};
  extra?: {count: number; examples: string[]};
  /** `version`: the version the revision published, and the next one the page offers. */
  version?: string;
  next?: string;
  /** `terms`: the revision's terms these files no longer define, each with the kinds it lost. */
  terms?: Array<{iri: string; kinds: Array<'type' | 'field' | 'viewpoint' | 'concept'>}>;
  /** `checks`: how many errors. */
  count?: number;
}

/** What the page sends over the port. `changed` says whether the project differs from what was opened. */
export type StudioHostReply =
  | {type: 'ready'; baseIri: string; revision: number | null; version: string; changed: boolean; problems: StudioHostProblem[]}
  | {type: 'refused'; problem: StudioHostProblem}
  | {type: 'state'; changed: boolean; problems: StudioHostProblem[]}
  | {type: 'files'; changed: boolean; files: StudioHostDocument[]}
  | {type: 'blocked'; changed: boolean; problems: StudioHostProblem[]};
