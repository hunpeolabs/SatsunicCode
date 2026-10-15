import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  type Auth,
} from "firebase/auth";
type Moment = {
  isDismissedMoment: () => boolean;
};
type GoogleIdentity = {
  initialize: (options: {
    client_id: string;
    callback: (result: { credential: string }) => void;
    auto_select: boolean;
  }) => void;
  prompt: (callback?: (moment: Moment) => void) => void;
  cancel: () => void;
  disableAutoSelect: () => void;
};
const identity = () =>
  (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google
    ?.accounts.id;
let loader: Promise<void> | undefined;
function loadIdentity(): Promise<void> {
  if (identity()) return Promise.resolve();
  if (loader) return loader;
  loader = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    let timeout: ReturnType<typeof setTimeout>;
    const finish = (error?: Error) => {
      clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else resolve();
    };
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () =>
      finish(identity() ? undefined : new Error("Google identity unavailable"));
    script.onerror = () => finish(new Error("Google identity unavailable"));
    timeout = setTimeout(
      () => finish(new Error("Google identity timed out")),
      15000,
    );
    document.head.appendChild(script);
  }).catch((error) => {
    loader = undefined;
    throw error;
  });
  return loader;
}
let activePrompt: (() => void) | undefined;
let promptEpoch = 0;
let credentialExchangePending = false;
let popup: Promise<"completed" | "cancelled"> | undefined;
function cancelGooglePrompt() {
  promptEpoch++;
  const stop = activePrompt;
  if (stop) stop();
}
export function startGooglePopup(
  auth: Auth,
): Promise<"completed" | "cancelled"> {
  if (popup) return popup;
  if (auth.app.options.projectId !== "satsuniccode" || auth.emulatorConfig)
    return Promise.reject(
      new Error("BLOCKED_EXTERNAL: production Google Auth required"),
    );
  if (credentialExchangePending)
    return Promise.reject(new Error("GOOGLE_SIGN_IN_IN_PROGRESS"));
  let operation: ReturnType<typeof signInWithPopup>;
  try {
    cancelGooglePrompt();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    // Invoke synchronously in the click stack, before awaiting anything.
    operation = signInWithPopup(auth, provider);
  } catch (error) {
    return Promise.reject(error);
  }
  popup = operation
    .then(
      () => "completed" as const,
      (error: unknown) => {
        const code = (error as { code?: string } | null)?.code;
        if (
          code === "auth/popup-closed-by-user" ||
          code === "auth/cancelled-popup-request"
        )
          return "cancelled" as const;
        throw error;
      },
    )
    .finally(() => {
      popup = undefined;
    });
  return popup;
}
export function stopGoogleAutoSignIn() {
  if (!activePrompt) identity()?.cancel();
  cancelGooglePrompt();
  identity()?.disableAutoSelect();
}
/** GIS ID token is exchanged only with this project's Firebase Auth. Never log it. */
export async function startGoogleOneTap(
  auth: Auth,
  clientId: string,
  onError: () => void,
  signal?: AbortSignal,
  onDismissed?: () => void,
): Promise<() => void> {
  if (
    auth.app.options.projectId !== "satsuniccode" ||
    auth.emulatorConfig ||
    !/^295420145391-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(
      clientId,
    )
  )
    throw new Error(
      "BLOCKED_EXTERNAL: satsuniccode Google OAuth configuration required",
    );
  if (signal?.aborted || popup || credentialExchangePending) return () => {};
  cancelGooglePrompt();
  const epoch = promptEpoch;
  await loadIdentity();
  if (signal?.aborted || popup || epoch !== promptEpoch) return () => {};
  const gis = identity();
  if (!gis) throw new Error("Google identity unavailable");
  let active = true,
    exchanging = false;
  const stop = () => {
    if (!active) return;
    active = false;
    if (activePrompt === stop) {
      activePrompt = undefined;
      gis.cancel();
    }
    signal?.removeEventListener("abort", stop);
  };
  activePrompt = stop;
  signal?.addEventListener("abort", stop, { once: true });
  gis.initialize({
    client_id: clientId,
    auto_select: false,
    callback: ({ credential }) => {
      if (!active || exchanging || !credential) return;
      exchanging = true;
      credentialExchangePending = true;
      void signInWithCredential(auth, GoogleAuthProvider.credential(credential))
        .catch(() => {
          exchanging = false;
          if (active) onError();
        })
        .finally(() => {
          credentialExchangePending = false;
        });
    },
  });
  gis.prompt((moment) => {
    // FedCM may omit display notifications. Do not infer success from prompt().
    if (active && !exchanging && moment.isDismissedMoment()) onDismissed?.();
  });
  return stop;
}
