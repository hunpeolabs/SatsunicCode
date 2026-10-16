import { expect, it, vi } from "vitest";
import {
  RunController,
  type Executor,
} from "../../apps/web/src/features/workspace/visualizer/executor";
import {
  failedTrace,
  type Request,
  type Trace,
} from "../../apps/web/src/features/workspace/visualizer/trace";
const request = (runId: string): Request => ({
  runId,
  source: "",
  input: [],
  inputId: "[]",
  entry: "solve",
  revision: runId,
  language: "javascript",
});
it("cancels earlier work and ignores even a late obsolete result", () => {
  const callbacks: ((trace: Trace) => void)[] = [];
  const cancel = vi.fn(),
    done = vi.fn();
  const executor: Executor = (_r, d) => {
    callbacks.push(d);
    return { cancel };
  };
  const c = new RunController(executor);
  c.run(request("a"), done, () => {});
  c.run(request("b"), done, () => {});
  callbacks[0]!(failedTrace(request("a"), "ready", "old"));
  expect(done).not.toHaveBeenCalled();
  callbacks[1]!(failedTrace(request("b"), "ready", "new"));
  expect(done).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledTimes(1);
  c.cancel();
  callbacks[1]!(failedTrace(request("b"), "ready", "late"));
  expect(done).toHaveBeenCalledTimes(1);
});
