import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { prepareNativePublicInput } from "../../functions/src/execution/native-public-input";
import { publicInvocations } from "../../content/original/js/public-invocations";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
function request(index = 0, language: "javascript" | "typescript" = "javascript") {
  const p = publicInvocations[index]!;
  return { schemaVersion: "dsa-execution-v1", requestId: randomUUID(), mode: "run",
    problemRevision: p.binding.revision, hashFormat: p.binding.hashFormat,
    publicArtifactHash: p.binding.publicArtifactHash, interface: p.binding.interface,
    publicExampleOrdinal: p.ordinal, language, source: "OWNED INERT DATA; never evaluated" };
}
describe("native public transport projection; data only, no learner execution", () => {
  it.each(["javascript", "typescript"] as const)("covers all 90 registered programs in %s without sending their witnesses", language => {
    expect(publicInvocations).toHaveLength(90);
    publicInvocations.forEach((p, index) => {
      const input = request(index, language), result = prepareNativePublicInput(input);
      const data = JSON.parse(result.rawInput);
      expect(Object.keys(data.program).sort()).toEqual(Object.keys(p).filter(k => k !== "witness").sort());
      expect(data.program.actions).toEqual(p.actions);
      expect(data.program).not.toHaveProperty("witness");
      expect(data).not.toHaveProperty("expected");
      expect(data.sourceHash).toBe(sha(input.source));
      expect(data.programHash).toBe(sha(JSON.stringify(data.program)));
      expect(result.inputDigest).toBe(sha(result.rawInput));
      expect(result.byteLength).toBe(Buffer.byteLength(result.rawInput, "utf8"));
      expect(result.caseId).toBe(p.caseId);
    });
  });
  it("rejects foreign publication, ordinal, interface, language and caller programs before delivery", () => {
    const input = request();
    for (const patch of [{publicArtifactHash: "b".repeat(64)}, {problemRevision:"dsa-999-v1"},
      {publicExampleOrdinal:3}, {interface:"json-solve-v1"}, {language:"python"},
      {program: publicInvocations[0]}, {expected: []}, {source:"\ud800"}])
      expect(() => prepareNativePublicInput({...input,...patch})).toThrow();
    const {publicExampleOrdinal,...rest}=input;
    expect(() => prepareNativePublicInput({...rest,mode:"submit"})).toThrow("NATIVE_PUBLIC_RUN_REQUIRED");
  });
  it("binds literal source bytes without executing them or modifying the registry", () => {
    const before = JSON.stringify(publicInvocations), input = request();
    const source = "globalThis.__NEVER_EXECUTE_NATIVE_TEST__ = true; 🧪";
    const result = prepareNativePublicInput({...input,source});
    expect(result.sourceHash).toBe(sha(source));
    expect(JSON.parse(result.rawInput).source).toBe(source);
    expect(Reflect.get(globalThis,"__NEVER_EXECUTE_NATIVE_TEST__")).toBeUndefined();
    expect(JSON.stringify(publicInvocations)).toBe(before);
  });
});
