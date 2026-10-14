import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import type {
  ProtectionAction,
  ProtectionEnvelope,
  ProtectionDetails,
} from "../../../../packages/contracts/src/protection";

export class VerificationError extends Error {
  constructor(
    public reason:
      | "cancelled"
      | "session_changed"
      | "unavailable"
      | "expired"
      | "pending"
      | "not_sent"
      | "incomplete"
      | "limited",
  ) {
    super(reason);
    this.name = "VerificationError";
  }
}
/** Recovery keeps the original account boundary across later UI renders. */
export function bindProtectionWork<A extends unknown[], T>(
  work: (...args: A) => Promise<T>,
) {
  const uid = auth.currentUser?.uid;
  return (...args: A) => {
    if (auth.currentUser?.uid !== uid)
      throw new VerificationError("session_changed");
    return work(...args);
  };
}
type ProtectionJob = { controller: AbortController; dispatches: number };
const jobs = new Set<ProtectionJob>(),
  jobForSignal = new WeakMap<AbortSignal, ProtectionJob>();
export function beginProtectionJob() {
  if ([...jobs].some((job) => !job.controller.signal.aborted))
    throw new VerificationError("unavailable");
  const job: ProtectionJob = {
    controller: new AbortController(),
    dispatches: 0,
  };
  jobs.add(job);
  jobForSignal.set(job.controller.signal, job);
  return {
    signal: job.controller.signal,
    cancel: () =>
      job.controller.abort(
        new VerificationError(job.dispatches ? "pending" : "cancelled"),
      ),
    finish: () => {
      jobs.delete(job);
    },
  };
}
export function cancelProtectionJobs() {
  for (const job of jobs)
    job.controller.abort(
      new VerificationError(job.dispatches ? "pending" : "cancelled"),
    );
}
function abortError(signal: AbortSignal) {
  return signal.reason instanceof VerificationError
    ? signal.reason
    : new VerificationError("cancelled");
}
type Enterprise = {
  ready: (callback: () => void) => void;
  execute: (key: string, input: { action: string }) => Promise<string>;
};
type GoogleWindow = Window & { grecaptcha?: { enterprise?: Enterprise } };
export type VerificationView = {
  id: number;
  action: ProtectionAction;
  attemptId: string;
  locale: "vi" | "en";
  phase: "loading" | "ready" | "verifying" | "error" | "expired";
};
let view: VerificationView | null = null,
  serial = 0;
const listeners = new Set<() => void>();
let pending: {
  resolve: (value: ProtectionEnvelope) => void;
  reject: (error: VerificationError) => void;
  cleanup: () => void;
} | null = null;
const scripts = new Map<string, Promise<void>>();
export const subscribeVerification = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const verificationSnapshot = () => view;
function update(next: VerificationView | null) {
  view = next;
  for (const listener of listeners) listener();
}
function bounded<T>(
  work: Promise<T>,
  signal: AbortSignal,
  ms: number,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const clean = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      clean();
      reject(abortError(signal));
    };
    timer = setTimeout(() => {
      clean();
      reject(new VerificationError("unavailable"));
    }, ms);
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    work.then(
      (value) => {
        clean();
        resolve(value);
      },
      (error) => {
        clean();
        reject(error);
      },
    );
  });
}
export function loadRecaptcha(
  key: string,
  locale: "vi" | "en",
  bindingId?: number,
  signal?: AbortSignal,
): Promise<void> {
  const cacheKey = bindingId === undefined ? key : `${key}:${bindingId}`;
  const existing = scripts.get(cacheKey);
  if (existing) return existing;
  const work = new Promise<void>((resolve, reject) => {
    let settled = false,
      script: HTMLScriptElement | null = null;
    let timer: ReturnType<typeof setTimeout>;
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (script) script.onload = script.onerror = null;
    };
    const fail = (error: VerificationError) => {
      if (settled) return;
      settled = true;
      cleanup();
      script?.remove();
      reject(error);
    };
    const abort = () =>
      fail(signal ? abortError(signal) : new VerificationError("cancelled"));
    timer = setTimeout(() => fail(new VerificationError("unavailable")), 15000);
    if (signal?.aborted) {
      abort();
      return;
    }
    script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/enterprise.js?render=${encodeURIComponent(key)}&hl=${locale}`;
    script.async = true;
    script.dataset.feedcodeRecaptcha = key;
    script.onload = () => {
      const enterprise = (window as GoogleWindow).grecaptcha?.enterprise;
      if (!enterprise) {
        fail(new VerificationError("unavailable"));
        return;
      }
      enterprise.ready(() => {
        if (settled) return;
        settled = true;
        cleanup();
        if (bindingId !== undefined) script?.remove();
        resolve();
      });
    };
    script.onerror = () => fail(new VerificationError("unavailable"));
    signal?.addEventListener("abort", abort, { once: true });
    document.head.append(script);
  });
  scripts.set(cacheKey, work);
  void work.catch(() => {
    scripts.delete(cacheKey);
  });
  if (bindingId !== undefined)
    void work
      .finally(() => {
        scripts.delete(cacheKey);
      })
      .catch(() => {});
  return work;
}
function clientConfig() {
  return {
    enabled: import.meta.env.VITE_RECAPTCHA_ENABLED === "true",
    scoreKey: (import.meta.env.VITE_RECAPTCHA_SCORE_SITE_KEY ?? "") as string,
    challengeKey: (import.meta.env.VITE_RECAPTCHA_CHALLENGE_SITE_KEY ??
      "") as string,
  };
}
export const challengeSiteKey = () => clientConfig().challengeKey;
export const verificationActions: ProtectionAction[] = [
  "community_review_send",
  "community_salary_send",
  "community_report_send",
  "community_company_send",
  "community_logo_upload",
];
export async function scoreToken(
  action: ProtectionAction,
  signal: AbortSignal,
  locale: "vi" | "en",
): Promise<ProtectionEnvelope> {
  const config = clientConfig();
  if (!config.enabled || !config.scoreKey || !config.challengeKey)
    throw new VerificationError("unavailable");
  await bounded(loadRecaptcha(config.scoreKey, locale), signal, 15000);
  if (signal.aborted) throw new VerificationError("cancelled");
  const enterprise = (window as GoogleWindow).grecaptcha?.enterprise;
  if (!enterprise) throw new VerificationError("unavailable");
  const token = await bounded(
    enterprise.execute(config.scoreKey, { action }),
    signal,
    15000,
  );
  if (typeof token !== "string" || token.length < 10 || token.length > 12000)
    throw new VerificationError("unavailable");
  return { stage: "score", token };
}
export function cancelVerification(
  reason: VerificationError["reason"] = "cancelled",
) {
  const current = pending;
  pending = null;
  update(null);
  current?.cleanup();
  current?.reject(new VerificationError(reason));
}
export function beginVerification(id: number) {
  if (view?.id === id) update({ ...view, phase: "verifying" });
}
export function failVerification(id: number, expired = false) {
  if (view?.id === id)
    update({ ...view, phase: expired ? "expired" : "error" });
}
export function completeVerification(id: number, token: string) {
  if (
    !view ||
    view.id !== id ||
    view.phase !== "verifying" ||
    !pending ||
    typeof token !== "string" ||
    token.length < 10 ||
    token.length > 12000
  )
    return;
  const current = pending,
    attemptId = view.attemptId;
  pending = null;
  update(null);
  current.cleanup();
  current.resolve({ stage: "challenge", token, attemptId });
}
async function challenge(
  action: ProtectionAction,
  attemptId: string,
  signal: AbortSignal,
  locale: "vi" | "en",
) {
  if (pending) throw new VerificationError("pending");
  const { mountVerificationHost } = await import("./VerificationHost");
  if (signal.aborted) throw new VerificationError("cancelled");
  if (pending) throw new VerificationError("pending");
  mountVerificationHost();
  return new Promise<ProtectionEnvelope>((resolve, reject) => {
    const id = ++serial;
    const abort = () => {
      if (view?.id === id) cancelVerification();
    };
    const timer = setTimeout(() => {
      if (view?.id === id) cancelVerification("expired");
    }, 110000);
    pending = {
      resolve,
      reject,
      cleanup: () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      },
    };
    signal.addEventListener("abort", abort, { once: true });
    update({ id, action, attemptId, locale, phase: "loading" });
  });
}
export function verificationReady(id: number) {
  if (view?.id === id && view.phase === "loading")
    update({ ...view, phase: "ready" });
}
export function verificationDetails(error: unknown): ProtectionDetails | null {
  const details = (error as { details?: Partial<ProtectionDetails> } | null)
    ?.details;
  return details?.kind === "recaptcha" &&
    [
      "score_required",
      "challenge_required",
      "pending",
      "expired",
      "unavailable",
      "rejected",
      "limited",
    ].includes(details.reason ?? "")
    ? (details as ProtectionDetails)
    : null;
}
/** Finite score→optional step-up sequence; receipt/grant retry first, never background resubmission. */
export async function protectedCall<T>(
  action: ProtectionAction,
  retry: boolean,
  send: (envelope?: ProtectionEnvelope) => Promise<T>,
  lookupOnly = false,
  parentSignal?: AbortSignal,
): Promise<T> {
  const uid = auth.currentUser?.uid,
    controller = new AbortController();
  if (!uid) throw new VerificationError("session_changed");
  if (parentSignal?.aborted) throw abortError(parentSignal);
  const parentAbort = () => controller.abort(parentSignal?.reason);
  parentSignal?.addEventListener("abort", parentAbort, { once: true });
  const locale = document.documentElement.lang === "en" ? "en" : "vi";
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user?.uid !== uid)
      controller.abort(new VerificationError("session_changed"));
  });
  const checkSession = () => {
    if (auth.currentUser?.uid !== uid)
      throw new VerificationError("session_changed");
    if (controller.signal.aborted) throw abortError(controller.signal);
  };
  const dispatch = async (envelope?: ProtectionEnvelope) => {
    checkSession();
    const job = parentSignal ? jobForSignal.get(parentSignal) : undefined;
    if (job) job.dispatches++;
    try {
      const value = await bounded(send(envelope), controller.signal, 80000);
      checkSession();
      return value;
    } catch (error) {
      // A dispatch timeout or session switch cannot prove the server did not commit.
      if (
        error instanceof VerificationError &&
        ["unavailable", "session_changed"].includes(error.reason)
      )
        throw new VerificationError("pending");
      throw error;
    } finally {
      if (job) job.dispatches--;
    }
  };
  try {
    let envelope: ProtectionEnvelope | undefined = lookupOnly
      ? { stage: "receipt" }
      : !retry && clientConfig().enabled
        ? await scoreToken(action, controller.signal, locale)
        : undefined;
    for (let step = 0; step < 3; step++) {
      try {
        return await dispatch(envelope);
      } catch (error) {
        if (error instanceof VerificationError && error.reason === "pending")
          throw error;
        checkSession();
        const details = verificationDetails(error);
        if (!details) throw error;
        if (lookupOnly) throw new VerificationError("pending");
        if (details.reason === "score_required" && !envelope) {
          envelope = await scoreToken(action, controller.signal, locale);
          continue;
        }
        if (
          details.reason === "challenge_required" &&
          envelope?.stage !== "challenge" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            details.attemptId ?? "",
          )
        ) {
          envelope = await challenge(
            action,
            details.attemptId!,
            controller.signal,
            locale,
          );
          continue;
        }
        throw new VerificationError(
          details.reason === "limited"
            ? "limited"
            : details.reason === "pending"
              ? "pending"
              : details.reason === "expired"
                ? "expired"
                : details.reason === "rejected"
                  ? "incomplete"
                  : "unavailable",
        );
      }
    }
    throw new VerificationError("unavailable");
  } finally {
    unsubscribe();
    parentSignal?.removeEventListener("abort", parentAbort);
    controller.abort();
  }
}
