export interface CommandRequest {
  name: string;
  data: Record<string, unknown>;
  success?: (value: unknown) => void | Promise<void>;
}
/** An uncertain outcome must keep both the original payload and its view callback. */
export function selectCommand(
  pending: CommandRequest | null,
  uncertain: boolean,
  next: CommandRequest,
): CommandRequest {
  return uncertain && pending ? pending : next;
}
/** Transport already succeeded: a view callback failure must never resubmit it. */
export async function refreshConfirmed(
  request: CommandRequest,
  result: unknown,
): Promise<boolean> {
  try {
    await request.success?.(result);
    return true;
  } catch {
    return false;
  }
}

/** A rejected retry cannot establish what happened to an earlier lost response. */
export function commandOutcomeUncertain(
  error: unknown,
  previouslyUnconfirmed = false,
): boolean {
  if (previouslyUnconfirmed) return true;
  const code =
    typeof error === "object" && error && "code" in error
      ? String(error.code).replace(/^functions\//, "")
      : "";
  return ![
    "aborted",
    "permission-denied",
    "unauthenticated",
    "failed-precondition",
    "invalid-argument",
    "already-exists",
    "not-found",
    "resource-exhausted",
    "studio/not-configured",
    "studio/offline",
  ].includes(code);
}
