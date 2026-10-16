import { emptyState, type Delta, type State, type Trace } from "./trace";
export function apply(state: State, changes: Delta[]): void {
  for (const d of changes) {
    switch (d.op) {
      case "frame":
        state.frames.push(structuredClone(d.frame));
        break;
      case "pop":
        state.frames = state.frames.filter((f) => f.id !== d.id);
        break;
      case "local": {
        const f = state.frames.find((f) => f.id === d.frame);
        if (f) f.locals[d.name] = d.value;
        break;
      }
      case "delete": {
        const f = state.frames.find((f) => f.id === d.frame);
        if (f) delete f.locals[d.name];
        break;
      }
      case "heap":
        state.heap[d.id] = structuredClone(d.value);
        break;
      case "write": {
        const h = state.heap[d.id];
        if (h) {
          if (d.value === undefined) delete h.entries[d.key];
          else h.entries[d.key] = d.value;
          if (d.length !== undefined) h.length = d.length;
        }
        break;
      }
      case "output":
        state.output.push(d.value);
        break;
    }
  }
}
export function replay(trace: Trace, index: number): State {
  const target = Math.min(
    trace.events.length - 1,
    Math.max(-1, Math.floor(index)),
  );
  let checkpoint: Trace["checkpoints"][number] | undefined;
  for (const c of trace.checkpoints) {
    if (c.at > target) break;
    checkpoint = c;
  }
  const state = checkpoint ? structuredClone(checkpoint.state) : emptyState();
  for (let i = (checkpoint?.at ?? -1) + 1; i <= target; i++)
    apply(state, trace.events[i]!.deltas);
  return state;
}
