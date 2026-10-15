/** Transport bytes only. This collector does not authenticate a receipt or award a verdict.
 * Use the provider's binary exec streams; re-encoding text stdout cannot recover invalid UTF-8. */
export async function collectBinaryOutput(
  stdout: ReadableStream<Uint8Array>,
  stderr: ReadableStream<Uint8Array>,
  deadlineMs: number,
  maxBytes = 65536,
) {
  const remaining = deadlineMs - Date.now();
  if (!Number.isSafeInteger(deadlineMs) || remaining <= 0 || remaining > 120000 ||
      !Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 65536)
    throw Error("INVALID_OUTPUT_POLICY");
  let bytes = 0, chunks = 0;
  let stop!: (error: Error) => void;
  const stopped = new Promise<never>((_, reject) => { stop = reject; });
  void stopped.catch(() => {});
  const timer = setTimeout(() => stop(Error("PROVIDER_DEADLINE")), remaining);
  async function consume(stream: ReadableStream<Uint8Array>) {
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const parts: Uint8Array[] = [];
    let size = 0;
    try {
      reader = stream.getReader();
      for (;;) {
        // A stream of immediately resolved empty chunks must not starve the timer forever.
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        const part = await Promise.race([reader.read(), stopped]);
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        if (part.done) break;
        if (!(part.value instanceof Uint8Array)) throw Error("NON_BINARY_OUTPUT");
        if (++chunks > 65536) throw Error("OUTPUT_CHUNK_LIMIT");
        bytes += part.value.byteLength;
        if (bytes > maxBytes) throw Error("OUTPUT_LIMIT");
        if (part.value.byteLength) {
          const copy = Uint8Array.from(part.value);
          parts.push(copy);
          size += copy.byteLength;
        }
      }
      const output = new Uint8Array(size);
      let at = 0;
      for (const part of parts) { output.set(part, at); at += part.byteLength; }
      return output;
    } catch (error) {
      stop(error instanceof Error ? error : Error("OUTPUT_INTERRUPTED"));
      throw error;
    } finally {
      // A broken remote cancellation may never settle. It cannot hold up the caller.
      void reader?.cancel().catch(() => {});
      try { reader?.releaseLock(); } catch { /* pending read cancellation */ }
    }
  }
  try {
    const [out, err] = await Promise.all([consume(stdout), consume(stderr)]);
    return { stdout: out, stderr: err, bytes };
  } finally { clearTimeout(timer); }
}

/** Internal fixed envelope profile. Payload/proof limits are not changed by framing. */
export const FRAMED_OUTPUT_LIMITS = Object.freeze({ bytes: 67600, nonemptyChunks: 67600,
  emptyChunks: 4096, totalChunks: 71696 });

/** Raw transport only; completion/provenance/phase remain the trusted verifier's responsibility. */
export async function collectFramedOutput(
  stdout: ReadableStream<Uint8Array>, stderr: ReadableStream<Uint8Array>, deadlineMs: number,
) {
  const remaining = deadlineMs - Date.now();
  if (!Number.isSafeInteger(deadlineMs) || remaining <= 0 || remaining > 120000)
    throw Error("INVALID_OUTPUT_POLICY");
  let bytes = 0, total = 0, nonempty = 0, empty = 0;
  let stop!: (error: Error) => void;
  const stopped = new Promise<never>((_, reject) => { stop = reject; });
  void stopped.catch(() => {});
  const timer = setTimeout(() => stop(Error("PROVIDER_DEADLINE")), remaining);
  async function consume(stream: ReadableStream<Uint8Array>) {
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const parts: Uint8Array[] = []; let size = 0;
    try {
      reader = stream.getReader();
      for (;;) {
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        const part = await Promise.race([reader.read(), stopped]);
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        if (part.done) break;
        if (!(part.value instanceof Uint8Array)) throw Error("NON_BINARY_OUTPUT");
        const length = part.value.byteLength;
        if (++total > FRAMED_OUTPUT_LIMITS.totalChunks ||
            (length ? ++nonempty > FRAMED_OUTPUT_LIMITS.nonemptyChunks : ++empty > FRAMED_OUTPUT_LIMITS.emptyChunks))
          throw Error("OUTPUT_CHUNK_LIMIT");
        bytes += length;
        if (bytes > FRAMED_OUTPUT_LIMITS.bytes) throw Error("OUTPUT_LIMIT");
        if (length) { const copy = Uint8Array.from(part.value); parts.push(copy); size += copy.byteLength; }
      }
      const output = new Uint8Array(size); let at = 0;
      for (const part of parts) { output.set(part, at); at += part.byteLength; }
      return output;
    } catch (error) {
      stop(error instanceof Error ? error : Error("OUTPUT_INTERRUPTED"));
      throw error;
    } finally {
      void reader?.cancel().catch(() => {});
      try { reader?.releaseLock(); } catch { /* Pending read cancellation never blocks completion. */ }
    }
  }
  try {
    const [out, err] = await Promise.all([consume(stdout), consume(stderr)]);
    return { stdout: out, stderr: err, bytes };
  } finally { clearTimeout(timer); }
}

/** Fixed text transport profile; ASCII only, shared across stdout and stderr. */
export const ASCII_OUTPUT_LIMITS = Object.freeze({ bytes: 90276, nonemptyChunks: 90276,
  emptyChunks: 4096, totalChunks: 94372 });
export async function collectAsciiEnvelopeOutput(
  stdout: ReadableStream<string>, stderr: ReadableStream<string>, deadlineMs: number,
) {
  const remaining = deadlineMs - Date.now();
  if (!Number.isSafeInteger(deadlineMs) || remaining <= 0 || remaining > 120000)
    throw Error("INVALID_OUTPUT_POLICY");
  let bytes = 0, total = 0, nonempty = 0, empty = 0;
  let stop!: (error: Error) => void;
  const stopped = new Promise<never>((_, reject) => { stop = reject; });
  void stopped.catch(() => {});
  const timer = setTimeout(() => stop(Error("PROVIDER_DEADLINE")), remaining);
  async function consume(stream: ReadableStream<string>) {
    let reader: ReadableStreamDefaultReader<string> | undefined;
    const parts: string[] = [];
    try {
      reader = stream.getReader();
      for (;;) {
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        const part = await Promise.race([reader.read(), stopped]);
        if (Date.now() >= deadlineMs) throw Error("PROVIDER_DEADLINE");
        if (part.done) break;
        if (typeof part.value !== "string" || /[^\x00-\x7f]/.test(part.value)) throw Error("NON_ASCII_OUTPUT");
        const length = part.value.length;
        if (++total > ASCII_OUTPUT_LIMITS.totalChunks ||
            (length ? ++nonempty > ASCII_OUTPUT_LIMITS.nonemptyChunks : ++empty > ASCII_OUTPUT_LIMITS.emptyChunks))
          throw Error("OUTPUT_CHUNK_LIMIT");
        bytes += length;
        if (bytes > ASCII_OUTPUT_LIMITS.bytes) throw Error("OUTPUT_LIMIT");
        if (length) parts.push(part.value);
      }
      return parts.join("");
    } catch (error) {
      stop(error instanceof Error ? error : Error("OUTPUT_INTERRUPTED"));
      throw error;
    } finally {
      void reader?.cancel().catch(() => {});
      try { reader?.releaseLock(); } catch { /* Pending read cancellation never blocks completion. */ }
    }
  }
  try {
    const [out, err] = await Promise.all([consume(stdout), consume(stderr)]);
    return { stdout: out, stderr: err, bytes };
  } finally { clearTimeout(timer); }
}
