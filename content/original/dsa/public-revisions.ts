/** Source-owned revision selectors. This file grants no publication/runtime authority. */
import originalIds from "./ids.json";
import type { DsaReaderBinding } from "./public-index-contract";

// Original allocations remain stable family anchors. A future selector may choose
// a new explicit source definition; it must never redefine an existing revision.
export const currentPublicRevisions: Readonly<Record<string, string>> = Object.freeze({ ...originalIds });
export type PublicArchiveRegistration = Readonly<{
  binding: DsaReaderBinding;
  sourceFile: string;
}>;
// Add only a reviewed exact binding and archive/{revision}.json literal after the
// generator freezes the original canonical bytes. No historical artifacts exist yet.
export const historicalPublicRegistrations: readonly PublicArchiveRegistration[] = Object.freeze([]);
