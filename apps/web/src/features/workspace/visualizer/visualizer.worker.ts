import { interpret } from "./interpreter";
import type { Request } from "./trace";
// No application imports or host bindings are exposed to interpreted source.
self.onmessage = (event: MessageEvent<Request>) => {
  self.postMessage({ phase: "analyzing", runId: event.data.runId });
  const trace = interpret(event.data, () =>
    self.postMessage({ phase: "running", runId: event.data.runId }),
  );
  self.postMessage({ phase: "done", trace });
};
