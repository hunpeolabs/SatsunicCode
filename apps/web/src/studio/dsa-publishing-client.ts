import { z } from "zod";
import { auth } from "../firebase";
import { call } from "./api";
import { studioInput } from "../../../../packages/domain/src/studio";
import {
  dsaBindingSchema,
  isStudioDsaInput,
  parseDsaMetadata,
  sameDsaBinding,
  studioDsaCommand,
  studioDsaDependency,
  studioDsaRecord,
  studioDsaResult,
} from "../../../../packages/domain/src/studio-dsa";
import type {
  StudioDsaCommand,
  StudioDsaResult,
} from "../../../../packages/domain/src/studio-dsa";

const detailSchema = z
  .object({
    record: studioDsaRecord,
    previewDependencies: z.array(studioDsaDependency).max(20),
    publicationsCursor: z.number().int().nonnegative().nullable(),
    publications: z
      .array(
        z
          .object({
            revision: z.number().int().positive(),
            publishedAtMs: z.number().positive(),
          })
          .strict(),
      )
      .max(20),
    dsaPublication: z
      .object({
        binding: dsaBindingSchema,
        pending: z
          .object({
            locale: z.enum(["en", "vi"]),
            versionKey: z.string().max(200),
            eligible: z.boolean(),
          })
          .strict()
          .nullable(),
        current: z
          .object({
            pairKey: z.string().max(200),
            promotionRevision: z.number().int().positive(),
          })
          .strict()
          .nullable(),
      })
      .strict(),
  })
  .strict()
  .refine(
    (d) =>
      sameDsaBinding(d.record.input.binding, d.dsaPublication.binding) &&
      (!d.dsaPublication.pending ||
        d.dsaPublication.pending.locale === d.record.input.locale),
    "DETAIL_BINDING_MISMATCH",
  );
export type BoundDetail = z.infer<typeof detailSchema>;
export function parseBoundDetail(raw: unknown, id: string): BoundDetail {
  const detail = parseDsaMetadata(detailSchema, raw);
  if (detail.record.id !== id) throw Error("DETAIL_ID_MISMATCH");
  return detail;
}
export function assertEditorialOwner(uid: string) {
  if (
    !auth.currentUser ||
    auth.currentUser.isAnonymous ||
    auth.currentUser.uid !== uid
  )
    throw Error("EDITORIAL_SESSION_CHANGED");
}
export async function editorialDetail(id: string, uid: string) {
  assertEditorialOwner(uid);
  const raw = await call<unknown>("getStudioContent", { id });
  assertEditorialOwner(uid);
  if (!raw || typeof raw !== "object" || !("record" in raw))
    throw Error("INVALID_EDITORIAL_DETAIL");
  const record = raw.record;
  if (
    record &&
    typeof record === "object" &&
    "input" in record &&
    isStudioDsaInput(record.input)
  )
    return { kind: "bound" as const, detail: parseBoundDetail(raw, id) };
  if (
    !record ||
    typeof record !== "object" ||
    !("id" in record) ||
    record.id !== id ||
    !("input" in record)
  )
    throw Error("INVALID_EDITORIAL_DETAIL");
  studioInput.parse(record.input);
  return { kind: "legacy" as const };
}
export async function changeBound(command: StudioDsaCommand, uid: string) {
  const normalized = parseDsaMetadata(studioDsaCommand, command);
  assertEditorialOwner(uid);
  const raw = await call<unknown>("changeStudioContent", normalized);
  assertEditorialOwner(uid);
  const result = parseDsaMetadata(studioDsaResult, raw);
  if (
    result.id !== command.id ||
    result.revision !== command.expectedRevision + 1
  )
    throw Error("CHANGE_RESULT_MISMATCH");
  const expectedStatuses: Partial<
    Record<StudioDsaCommand["action"], StudioDsaResult["status"]>
  > = {
    save: "draft",
    submit: "review",
    approve: "approved",
    publish: "approved",
    return: "draft",
  };
  const expectedStatus = expectedStatuses[normalized.action];
  if (expectedStatus && result.status !== expectedStatus)
    throw Error("CHANGE_STATUS_MISMATCH");
  if (normalized.action === "publish") {
    const publication = result.publication;
    if (
      normalized.expectedPromotionRevision === undefined ||
      !publication ||
      (!normalized.promotionIntent && publication.phase === "ROLLED_BACK") ||
      (normalized.promotionIntent && publication.phase !== "ROLLED_BACK") ||
      publication.promotionRevision !==
        (normalized.expectedPromotionRevision ?? -1) +
          (publication.phase === "STAGED" ? 0 : 1)
    )
      throw Error("CHANGE_PUBLICATION_MISMATCH");
  } else if (result.publication) throw Error("CHANGE_PUBLICATION_MISMATCH");
  return result;
}
