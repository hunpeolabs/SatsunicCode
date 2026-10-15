import type {
  StudioDsaCommand,
  StudioDsaResult,
} from "../../../../packages/domain/src/studio-dsa";
import {
  parseDsaMetadata,
  studioDsaCommand,
  studioDsaResult,
} from "../../../../packages/domain/src/studio-dsa";
import { auth } from "../firebase";
import { EDITORIAL_MANIFEST_SHA, sha256 } from "./dsa-publishing-manifest";
export type EditorialJournal = {
  actorHash: string;
  manifestHash: string;
  command: StudioDsaCommand;
  fingerprint: string;
  state: "uncertain" | "acknowledged";
  sentAtMs: number;
  result?: StudioDsaResult;
};
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("feedcode-editorial-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("journal");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(Error("JOURNAL_UNAVAILABLE"));
    request.onblocked = () => reject(Error("JOURNAL_BLOCKED"));
  });
}
async function transaction<T>(
  key: string,
  change?: (old: unknown) => { value: unknown; result: T; historyKey?: string },
): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("journal", change ? "readwrite" : "readonly");
      const store = tx.objectStore("journal"),
        request = store.get(key);
      let result: T;
      request.onsuccess = () => {
        try {
          if (change) {
            const next = change(request.result);
            store.put(next.value, key);
            if (next.historyKey) store.put(next.value, next.historyKey);
            result = next.result;
          } else result = request.result as T;
        } catch {
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = tx.onerror = () =>
        reject(Error("JOURNAL_TRANSACTION_FAILED"));
    });
  } finally {
    db.close();
  }
}
const key = (actor: string) =>
  `${auth.app.options.projectId}:${EDITORIAL_MANIFEST_SHA}:${actor}`;
export async function readEditorialJournal(
  actorHash: string,
  requestId?: string,
): Promise<EditorialJournal | undefined> {
  const raw = await transaction<EditorialJournal | undefined>(
    requestId ? `${key(actorHash)}:${requestId}` : key(actorHash),
  );
  if (!raw) return undefined;
  const command = parseDsaMetadata(studioDsaCommand, raw.command);
  if (
    raw.actorHash !== actorHash ||
    raw.manifestHash !== EDITORIAL_MANIFEST_SHA ||
    raw.fingerprint !== (await sha256(JSON.stringify(command))) ||
    !["uncertain", "acknowledged"].includes(raw.state)
  )
    throw Error("JOURNAL_CORRUPT");
  if (!Number.isSafeInteger(raw.sentAtMs) || raw.sentAtMs <= 0)
    throw Error("JOURNAL_CORRUPT");
  if (raw.state === "acknowledged") {
    const result = studioDsaResult.parse(raw.result);
    if (
      result.id !== command.id ||
      result.revision !== command.expectedRevision + 1
    )
      throw Error("JOURNAL_CORRUPT");
  }
  return { ...raw, command };
}
export async function beginEditorialCommand(
  actorHash: string,
  command: StudioDsaCommand,
): Promise<EditorialJournal> {
  const normalized = parseDsaMetadata(studioDsaCommand, command);
  const entry: EditorialJournal = {
    actorHash,
    manifestHash: EDITORIAL_MANIFEST_SHA,
    command: normalized,
    fingerprint: await sha256(JSON.stringify(normalized)),
    state: "uncertain",
    sentAtMs: Date.now(),
  };
  return transaction(key(actorHash), (old) => {
    if (
      old &&
      typeof old === "object" &&
      "state" in old &&
      old.state === "uncertain"
    )
      throw Error("UNRESOLVED_COMMAND");
    return { value: entry, result: entry };
  });
}
export async function acknowledgeEditorialCommand(
  entry: EditorialJournal,
  result: StudioDsaResult,
): Promise<void> {
  await transaction(key(entry.actorHash), (old) => {
    const current = old as EditorialJournal | undefined;
    if (
      !current ||
      current.fingerprint !== entry.fingerprint ||
      current.command.requestId !== entry.command.requestId
    )
      throw Error("JOURNAL_CONFLICT");
    return {
      value: {
        ...entry,
        state: "acknowledged",
        result: studioDsaResult.parse(result),
      },
      result: undefined,
      historyKey: `${key(entry.actorHash)}:${entry.command.requestId}`,
    };
  });
}
export async function fenceEditorialRetry(
  entry: EditorialJournal,
): Promise<EditorialJournal> {
  return transaction(key(entry.actorHash), (old) => {
    const current = old as EditorialJournal | undefined;
    if (
      !current ||
      current.state !== "uncertain" ||
      current.fingerprint !== entry.fingerprint ||
      current.command.requestId !== entry.command.requestId
    )
      throw Error("JOURNAL_CONFLICT");
    const next = { ...entry, sentAtMs: Date.now() };
    return { value: next, result: next };
  });
}
