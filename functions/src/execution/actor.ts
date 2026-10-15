import { HttpsError, type CallableRequest } from "firebase-functions/v2/https";
export type DsaCallableInput = Pick<CallableRequest<unknown>, "auth" | "app" | "data">;
/** Only the platform-verified callable request may supply auth/app. Never accept them inside data. */
export function dsaExecutionActor(request: DsaCallableInput): string {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "AUTH_REQUIRED");
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(auth.uid) || auth.token.firebase?.sign_in_provider === "anonymous" ||
      (process.env.FUNCTIONS_EMULATOR !== 'true' && auth.token.firebase?.sign_in_provider !== 'google.com'))
    throw new HttpsError("permission-denied", "EXECUTION_ACCESS_DENIED");
  // The trusted runtime environment, never a request flag, defines local emulator behavior.
  if (process.env.FUNCTIONS_EMULATOR !== "true" && !request.app)
    throw new HttpsError("permission-denied", "APP_CHECK_REQUIRED");
  return auth.uid;
}
