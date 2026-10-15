/** Source-owned revision selectors. This file grants no publication/runtime authority. */
import originalIds from "./ids.json";
import type { DsaReaderBinding } from "./public-index-contract";

// Original allocations remain stable family anchors. A future selector may choose
// a new explicit source definition; it must never redefine an existing revision.
export const currentPublicRevisions: Readonly<Record<string, string>> = Object.freeze({ ...originalIds,
  "is-subsequence": "dsa-005-v2",
  "find-pivot-index": "dsa-017-v2",
  "as-far-from-land-as-possible": "dsa-276-v2",
  "number-of-closed-islands": "dsa-280-v2",
  "number-of-enclaves": "dsa-281-v2",
  "evaluate-division": "dsa-284-v2",
  "min-cost-to-connect-all-points": "dsa-291-v2",
  "swim-in-rising-water": "dsa-294-v2",
  "stone-game-iii": "dsa-329-v2",
  "cache-with-time-limit": "dsa-434-v2",
  "array-prototype-last": "dsa-443-v2",
});
export type PublicArchiveRegistration = Readonly<{
  binding: DsaReaderBinding;
  sourceFile: string;
}>;
// Exact v1 bytes were frozen with serializePublicArchiveArtifact before editorial v2 corrections.
export const historicalPublicRegistrations: readonly PublicArchiveRegistration[] = Object.freeze([
  {
    "binding": {
      "slug": "is-subsequence",
      "revision": "dsa-005-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "967db3345eadb941da3ec459d84e6653ac44a8bc034825edf67d4b75c4ab52c6"
    },
    "sourceFile": "archive/dsa-005-v1.json"
  },
  {
    "binding": {
      "slug": "find-pivot-index",
      "revision": "dsa-017-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "a4b358b68039e77bddbc788cd02012cb51a4d679d97c29fba83d6f2ad1df2f88"
    },
    "sourceFile": "archive/dsa-017-v1.json"
  },
  {
    "binding": {
      "slug": "as-far-from-land-as-possible",
      "revision": "dsa-276-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "c41e6ff9d3c0bb4041ee6a3c67552067e8e8e79744142d79c03e5b9d7ec4da4c"
    },
    "sourceFile": "archive/dsa-276-v1.json"
  },
  {
    "binding": {
      "slug": "number-of-closed-islands",
      "revision": "dsa-280-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "ca45556341a193f808651c22e18fe885d2fda7863a34364b1ac913d058c79cc3"
    },
    "sourceFile": "archive/dsa-280-v1.json"
  },
  {
    "binding": {
      "slug": "number-of-enclaves",
      "revision": "dsa-281-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "740fb88de36e8f0e69ff694f3df5ca4afab12767adab0e8968c8f6b924f7ebba"
    },
    "sourceFile": "archive/dsa-281-v1.json"
  },
  {
    "binding": {
      "slug": "evaluate-division",
      "revision": "dsa-284-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "a314fa0c83225a7e49bc57f2ae9bf9db9518a6a882b222312aa3155f96f2a74f"
    },
    "sourceFile": "archive/dsa-284-v1.json"
  },
  {
    "binding": {
      "slug": "min-cost-to-connect-all-points",
      "revision": "dsa-291-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "66029e3f61f1ff818f7ffe158e293e90234f5f97f62ae3441607783df10489f4"
    },
    "sourceFile": "archive/dsa-291-v1.json"
  },
  {
    "binding": {
      "slug": "swim-in-rising-water",
      "revision": "dsa-294-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "42453d65108de9ba1e550f5436a15922323a55645aea2625f621379eeaf2cc85"
    },
    "sourceFile": "archive/dsa-294-v1.json"
  },
  {
    "binding": {
      "slug": "stone-game-iii",
      "revision": "dsa-329-v1",
      "interface": "json-solve-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "d9e84ccbe831d7028c62c0c28f7939cae8a199aeb9df117f574a4c5428c6984c"
    },
    "sourceFile": "archive/dsa-329-v1.json"
  },
  {
    "binding": {
      "slug": "cache-with-time-limit",
      "revision": "dsa-434-v1",
      "interface": "js-semantics-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "d19b35ed33a76791c475dbb2fdcfcff71569701bdf471e0b194dba5668c2e1d2"
    },
    "sourceFile": "archive/dsa-434-v1.json"
  },
  {
    "binding": {
      "slug": "array-prototype-last",
      "revision": "dsa-443-v1",
      "interface": "js-semantics-v1",
      "hashFormat": "dsa-public-artifact-v1",
      "publicArtifactHash": "0074cd2db18a73ec4c7fad375514a927e649e8a3644aba3f03cb94a76dfdf693"
    },
    "sourceFile": "archive/dsa-443-v1.json"
  }
]);
