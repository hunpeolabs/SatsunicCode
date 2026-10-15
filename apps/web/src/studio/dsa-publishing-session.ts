import {
  selectEditorialBatchActions,
  type EditorialBatchScope,
} from "./dsa-publishing-batch";
import type { StudioDsaCommand } from "../../../../packages/domain/src/studio-dsa";
import {
  assertEditorialOwner,
  changeBound,
  editorialDetail,
} from "./dsa-publishing-client";
import {
  acknowledgeEditorialCommand,
  beginEditorialCommand,
  fenceEditorialRetry,
  readEditorialJournal,
} from "./dsa-publishing-journal";
import { sha256, type EditorialManifest } from "./dsa-publishing-manifest";
import { auth } from "../firebase";
import {
  parseDsaMetadata,
  studioDsaCommand,
} from "../../../../packages/domain/src/studio-dsa";
import {
  assertEditorialPreflight,
  type EditorialPreflight,
} from "./dsa-publishing-preflight";
import { canonicalPublicJson } from "../../../../packages/contracts/src/dsa-public";
import { loadDsaPublicArtifact } from "../features/workspace/dsa-public-loader";
import { verifyEditorialPublicPair } from "./dsa-publishing-readback";
async function confirmPublicPair(manifest: EditorialManifest, slug: string) {
  try {
    return await verifyEditorialPublicPair(manifest, slug);
  } catch {
    throw Error("EDITORIAL_ACKNOWLEDGED_READBACK_PENDING");
  }
}
async function verifyCommandBase(
  command: StudioDsaCommand,
  uid: string,
  expectedInput?: unknown,
) {
  let loaded;
  try {
    loaded = await editorialDetail(command.id, uid);
  } catch (e) {
    if (
      command.action === "save" &&
      command.expectedRevision === 0 &&
      typeof e === "object" &&
      e !== null &&
      "code" in e &&
      e.code === "functions/not-found"
    )
      return;
    throw e;
  }
  if (
    loaded.kind !== "bound" ||
    loaded.detail.record.revision !== command.expectedRevision
  )
    throw Error("EDITORIAL_BASE_CHANGED");
  if (
    command.input &&
    canonicalPublicJson(command.input) !==
      canonicalPublicJson(loaded.detail.record.input)
  )
    throw Error("EDITORIAL_INPUT_CHANGED");
  if (
    expectedInput &&
    canonicalPublicJson(expectedInput) !==
      canonicalPublicJson(loaded.detail.record.input)
  )
    throw Error("EDITORIAL_INPUT_CHANGED");
  if (
    command.action === "approve" &&
    canonicalPublicJson(command.expectedDependencyKeys ?? []) !==
      canonicalPublicJson(loaded.detail.previewDependencies.map((d) => d.key))
  )
    throw Error("EDITORIAL_DEPENDENCIES_CHANGED");
  if (
    command.action === "publish" &&
    command.expectedPromotionRevision !==
      (loaded.detail.dsaPublication.current?.promotionRevision ?? 0)
  )
    throw Error("EDITORIAL_PROMOTION_CHANGED");
}
async function lease<T>(uid: string, run: (actorHash: string) => Promise<T>) {
  assertEditorialOwner(uid);
  if (document.visibilityState !== "visible" || !navigator.locks)
    throw Error("EDITORIAL_FOREGROUND_REQUIRED");
  const actorHash = await sha256(uid);
  return navigator.locks.request(
    `feedcode-editorial:${auth.app.options.projectId}:${actorHash}`,
    { ifAvailable: true },
    async (lock) => {
      if (!lock) throw Error("EDITORIAL_OTHER_TAB_BUSY");
      return run(actorHash);
    },
  );
}
async function send(
  uid: string,
  actorHash: string,
  command: StudioDsaCommand,
  preflight: EditorialPreflight | undefined,
  retry = false,
  expectedInput?: unknown,
) {
  await assertEditorialPreflight(
    preflight,
    auth.app.options.projectId ?? "",
    actorHash,
    command,
  );
  if (document.visibilityState !== "visible")
    throw Error("EDITORIAL_FOREGROUND_REQUIRED");
  assertEditorialOwner(uid);
  const previous = await readEditorialJournal(actorHash);
  if (previous && Date.now() - previous.sentAtMs < 1500)
    throw Error("EDITORIAL_PACING");
  let entry;
  if (retry) {
    if (
      !previous ||
      previous.state !== "uncertain" ||
      previous.command.requestId !== command.requestId ||
      previous.fingerprint !==
        (await sha256(
          JSON.stringify(parseDsaMetadata(studioDsaCommand, command)),
        ))
    )
      throw Error("EDITORIAL_RETRY_CONFLICT");
    entry = await fenceEditorialRetry(previous);
  } else {
    await verifyCommandBase(command, uid, expectedInput);
    entry = await beginEditorialCommand(actorHash, command);
  }
  assertEditorialOwner(uid);
  const started = performance.now();
  const result = await changeBound(entry.command, uid);
  await acknowledgeEditorialCommand(entry, result);
  return { result, acknowledgementMs: performance.now() - started };
}
/** Explicit foreground retry only; never a read-only receipt probe. */
export async function dispatchEditorialCommand(
  uid: string,
  command: StudioDsaCommand,
  preflight: EditorialPreflight | undefined,
  retry = false,
  manifest?: EditorialManifest,
) {
  return lease(uid, async (actor) => {
    const acknowledged = await send(uid, actor, command, preflight, retry);
    if (acknowledged.result.publication?.phase === "PROMOTED") {
      const record = manifest?.records.find((r) => r.id === command.id);
      if (!manifest || !record)
        throw Error("EDITORIAL_ACKNOWLEDGED_READBACK_PENDING");
      await confirmPublicPair(manifest, record.input.slug);
    }
    return acknowledged;
  });
}
export async function runEditorialBatch(
  uid: string,
  manifest: EditorialManifest,
  preflight: EditorialPreflight,
  stopped: () => boolean,
  progress: (completed: number, total: number, timingMs?: number) => void,
  scope: EditorialBatchScope = "all",
) {
  return lease(uid, async (actor) => {
    const actions = selectEditorialBatchActions(manifest, actor, scope);
    progress(0, actions.length);
    let completed = 0;
    const verified = new Set<string>();
    for (const action of actions) {
      if (stopped() || document.visibilityState !== "visible") return;
      assertEditorialOwner(uid);
      const history = await readEditorialJournal(
        actor,
        action.command.requestId,
      );
      if (history?.state === "acknowledged") {
        if (
          history.fingerprint !==
          (await sha256(
            JSON.stringify(parseDsaMetadata(studioDsaCommand, action.command)),
          ))
        )
          throw Error("EDITORIAL_HISTORY_CONFLICT");
        if (history.result?.publication?.phase === "PROMOTED")
          await confirmPublicPair(
            manifest,
            manifest.records.find((r) => r.id === action.command.id)!.input
              .slug,
          );
        progress(++completed, actions.length);
        continue;
      }
      const record = manifest.records.find((r) => r.id === action.command.id)!;
      if (!verified.has(record.input.slug)) {
        const artifact = await loadDsaPublicArtifact(record.input.binding);
        if (!artifact.ok) throw Error("EDITORIAL_ARTIFACT_UNVERIFIED");
        verified.add(record.input.slug);
      }
      if (action.command.action === "publish") {
        const opposite = manifest.records.find(
          (r) =>
            r.input.slug === record.input.slug &&
            r.input.locale !== record.input.locale,
        )!;
        const detail = await editorialDetail(opposite.id, uid);
        if (
          detail.kind !== "bound" ||
          canonicalPublicJson(detail.detail.record.input) !==
            canonicalPublicJson(opposite.input)
        )
          throw Error("EDITORIAL_OPPOSITE_LOCALE_CHANGED");
      }
      const previous = await readEditorialJournal(actor);
      const delay = previous ? 1500 - (Date.now() - previous.sentAtMs) : 0;
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      if (stopped() || document.visibilityState !== "visible") return;
      const sent = await send(
        uid,
        actor,
        action.command,
        preflight,
        false,
        record.input,
      );
      progress(++completed, actions.length, sent.acknowledgementMs);
      if (sent.result.publication?.phase === "PROMOTED")
        await confirmPublicPair(manifest, record.input.slug);
    }
  });
}
