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
