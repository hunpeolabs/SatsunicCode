import { LIMITS, failedTrace, type Request, type Trace } from "./trace";
import { validateTrace } from "./validation";
export type Execution = { cancel(): void };
export type Executor = (
  request: Request,
  done: (trace: Trace) => void,
  phase: (phase: "analyzing" | "running") => void,
) => Execution;
export const execute: Executor = (request, done, phase) => {
  if (
    request.source.length > LIMITS.source ||
    new TextEncoder().encode(JSON.stringify(request.input)).byteLength >
      LIMITS.input
  ) {
    done(
      failedTrace(
        request,
        "execution limit reached",
        "Source or input exceeds local visualization limits.",
      ),
    );
    return { cancel() {} };
  }
  let active = true;
  const worker = new Worker(
    new URL("./visualizer.worker.ts", import.meta.url),
    { type: "module" },
  );
  const finish = (trace: Trace) => {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    worker.terminate();
    done(trace);
  };
  const timer = setTimeout(
    () =>
      finish(
        failedTrace(
          request,
          "execution limit reached",
          "Worker deadline reached. No complete trace is available.",
        ),
      ),
    LIMITS.deadline + 500,
  );
  worker.onmessage = (event) => {
    if (!active) return;
    if (
      event.data?.phase === "analyzing" &&
      event.data.runId === request.runId
    ) {
      phase("analyzing");
      return;
    }
    if (event.data?.phase === "running" && event.data.runId === request.runId) {
      phase("running");
      return;
    }
    try {
      finish(validateTrace(event.data?.trace, request));
    } catch {
      finish(
        failedTrace(
          request,
          "runtime error",
          "The trace could not be verified. Run again.",
        ),
      );
    }
  };
  worker.onerror = () =>
    finish(
      failedTrace(
        request,
        "runtime error",
        "The local interpreter could not start. Run again.",
      ),
    );
  worker.postMessage(request);
  return {
    cancel() {
      active = false;
      clearTimeout(timer);
      worker.terminate();
    },
  };
};
/** Run ownership is checked even if a worker delivers after cancellation. */
export class RunController {
  private generation = 0;
  private work?: Execution;
  constructor(private executor: Executor = execute) {}
  cancel() {
    this.generation++;
    this.work?.cancel();
    this.work = undefined;
  }
  run(
    request: Request,
    done: (trace: Trace) => void,
    phase: (phase: "analyzing" | "running") => void,
  ) {
    this.cancel();
    const generation = this.generation;
    try {
      this.work = this.executor(
        request,
        (trace) => {
          if (
            generation === this.generation &&
            trace.request.runId === request.runId
          )
            done(trace);
        },
        (p) => {
          if (generation === this.generation) phase(p);
        },
      );
    } catch {
      done(
        failedTrace(
          request,
          "runtime error",
          "The local interpreter could not start.",
        ),
      );
    }
  }
}
