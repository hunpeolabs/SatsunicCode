import { HttpsError, type CallableRequest } from "firebase-functions/https";
import { assistantInputSchema } from "../../packages/contracts/src";

/** The assistant remains closed until model, quota and assessment approval exists.
 * Validate without creating a model client, persisting messages or emitting chunks.
 */
export async function rejectUnavailableAssistant(
  request: Pick<CallableRequest, "auth" | "data">,
): Promise<never> {
  if (!request.auth)
    throw new HttpsError("unauthenticated", "Authentication required.");
  if (!assistantInputSchema.safeParse(request.data).success)
    throw new HttpsError("invalid-argument", "Invalid assistant request.");
  throw new HttpsError(
    "unavailable",
    "Ask Satsunic has no approved Gemini configuration yet.",
  );
}
