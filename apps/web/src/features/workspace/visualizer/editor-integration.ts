/** Tiny external channel: playback updates the decoration, not the workspace React tree. */
export class HighlightChannel {
  private line: number | null = null;
  private listeners = new Set<() => void>();
  get = () => this.line;
  set = (line: number | null) => {
    if (this.line === line) return;
    this.line = line;
    this.listeners.forEach((f) => f());
  };
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
}
