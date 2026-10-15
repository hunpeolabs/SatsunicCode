import { createHash } from "node:crypto";
import { dsaExecutionInputSchema } from "../../../packages/contracts/src/execution";
import registry from "./native-public-programs.json";

/** Data projection only. This module grants no execution, qualification or verdict authority.
 * No private reference, oracle or expected observation is imported or delivered. */
export function prepareNativePublicInput(raw: unknown) {
  const input = dsaExecutionInputSchema.parse(raw);
  if (input.interface !== "js-semantics-v1" || input.mode !== "run")
    throw Error("NATIVE_PUBLIC_RUN_REQUIRED");
  const registered = registry.programs.find(p => p.binding.revision === input.problemRevision && p.ordinal === input.publicExampleOrdinal);
  if (!registered) throw Error("UNREGISTERED_PUBLIC_NATIVE_INVOCATION");
  const binding = {
    slug: registered.binding.slug, revision: input.problemRevision,
    interface: input.interface, hashFormat: input.hashFormat, publicArtifactHash: input.publicArtifactHash,
  };
  if (JSON.stringify(binding) !== JSON.stringify(registered.binding)) throw Error("UNREGISTERED_PUBLIC_NATIVE_INVOCATION");
  const program = registered;
  // Explicit allow-list: never spread a program containing its human-facing witness into runner input.
  const projection = {
    format: program.format, binding: program.binding, entrypoint: program.entrypoint,
    ordinal: program.ordinal, caseId: program.caseId, scriptRevision: program.scriptRevision,
    callbackRevision: program.callbackRevision, observerRevision: program.observerRevision,
    ...(program.clockRevision ? { clockRevision: program.clockRevision } : {}), actions: program.actions,
  };
  const sha = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
  const programText = JSON.stringify(projection);
  if (Buffer.byteLength(programText, "utf8") > 65536) throw Error("NATIVE_PROGRAM_TOO_LARGE");
  const sourceHash = sha(input.source), programHash = sha(programText);
  const rawInput = JSON.stringify({ format: "feedcode-native-public-input-v1", requestId: input.requestId,
    language: input.language, source: input.source, sourceHash, programHash, program: projection });
  if (Buffer.byteLength(rawInput, "utf8") > 200000) throw Error("NATIVE_INPUT_TOO_LARGE");
  // Only detached text and hashes leave this helper; callers cannot mutate a trusted program reference.
  return Object.freeze({ rawInput, inputDigest: sha(rawInput), sourceHash, programHash,
    caseId: program.caseId, byteLength: Buffer.byteLength(rawInput, "utf8") });
}
