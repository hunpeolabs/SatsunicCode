import { SEMANTIC_LIMITS, SEMANTIC_CLOCK_REVISION } from "../../original/js/schema";
/** Author-owned clock only. Native Promise checkpoints use a host task boundary.
 * No candidate source enters this process; this is not a containment boundary. */
export class AuthorClock {
  readonly revision = SEMANTIC_CLOCK_REVISION;
  now = 0;
  private sequence = 0;
  private timers = new Map<
    number,
    { deadline: number; sequence: number; callback: () => void }
  >();
  private observationFailure: { error: unknown } | undefined;
  registered = 0;
  peakActive = 0;
  setTimeout(callback: () => void, delay: number): number {
    if (
      !Number.isInteger(delay) ||
      delay < 0 ||
      delay > SEMANTIC_LIMITS.delayMs
    )
      throw Error("INVALID_TRUSTED_DELAY");
    if (
      ++this.registered > SEMANTIC_LIMITS.registeredTimers ||
      this.timers.size >= SEMANTIC_LIMITS.activeTimers
    )
      throw Error("AUTHOR_RESOURCE_EXCESS");
    const id = ++this.sequence;
    this.timers.set(id, { deadline: this.now + delay, sequence: id, callback });
    this.peakActive = Math.max(this.peakActive, this.timers.size);
    return id;
  }
  clearTimeout(id: number | undefined): void {
    if (id !== undefined) this.timers.delete(id);
  }
  /** Settlement observers report failures here; deliberately pending sources are never awaited. */
  reportObservationFailure(error: unknown): void {
    this.observationFailure ??= { error };
  }
  throwObservationFailure(): void {
    if (this.observationFailure) throw this.observationFailure.error;
  }
  async checkpoint(): Promise<void> {
    await new Promise<void>((resolve) => setImmediate(resolve));
    this.throwObservationFailure();
  }
  async advanceTo(time: number): Promise<void> {
    if (
      !Number.isInteger(time) ||
      time < this.now ||
      time > SEMANTIC_LIMITS.horizonMs
    )
      throw Error("INVALID_TRUSTED_TIME");
    await this.checkpoint();
    for (;;) {
      const next = [...this.timers.entries()]
        .filter(([, timer]) => timer.deadline <= time)
        .sort(
          (a, b) =>
            a[1].deadline - b[1].deadline || a[1].sequence - b[1].sequence,
        )[0];
      if (!next) break;
      this.timers.delete(next[0]);
      this.now = next[1].deadline;
      next[1].callback();
      await this.checkpoint();
    }
    this.now = time;
  }
  get activeTimers(): number {
    return this.timers.size;
  }
}
