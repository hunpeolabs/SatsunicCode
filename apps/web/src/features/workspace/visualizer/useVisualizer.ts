import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RunController } from "./executor";
import { type Trace } from "./trace";
import type { Selection } from "./workspace-adapter";
export function useVisualizer(
  source: string,
  language: string,
  selection: Selection,
  enabled: boolean,
) {
  const controller = useRef<RunController | null>(null);
  if (!controller.current) controller.current = new RunController();
  const [trace, setTrace] = useState<Trace>();
  const [phase, setPhase] = useState("idle"),
    [live, setLive] = useState(true);
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(() => {
    try {
      const v = Number(localStorage.getItem("feedcode.visualizer.speed"));
      return [0.5, 1, 2, 4].includes(v) ? v : 1;
    } catch {
      return 1;
    }
  });
  // Exact source comparison creates a monotonic local revision without storing source in the trace.
  const revisionKey = JSON.stringify([
    selection.problem,
    selection.entry,
    language,
    source,
  ]);
  const revisionState = useRef({ key: revisionKey, number: 1 });
  if (revisionState.current.key !== revisionKey)
    revisionState.current = {
      key: revisionKey,
      number: revisionState.current.number + 1,
    };
  const revision = String(revisionState.current.number);
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const identity = JSON.stringify([revision, selection.inputId]);
  const current = useRef(identity);
  current.current = identity;
  const sourceRef = useRef({ source, language, selection, revision, live });
  sourceRef.current = { source, language, selection, revision, live };
  const run = useCallback(() => {
    clearTimeout(debounce.current);
    const snapshot = sourceRef.current;
    if (
      document.hidden ||
      !enabled ||
      snapshot.selection.unavailable ||
      snapshot.language !== "javascript"
    )
      return;
    const id = current.current;
    setPlaying(false);
    setPhase("analyzing");
    controller.current!.run(
      {
        runId: crypto.randomUUID(),
        revision: snapshot.revision,
        language: snapshot.language,
        entry: snapshot.selection.entry,
        inputId: snapshot.selection.inputId,
        source: snapshot.source,
        input: snapshot.selection.input,
      },
      (result) => {
        if (current.current !== id) return;
        setTrace(result);
        setIndex(0);
        setPhase(result.outcome);
        setPlaying(
          sourceRef.current.live &&
            result.outcome === "ready" &&
            result.events.length > 1,
        );
      },
      (p) => {
        if (current.current === id) setPhase(p);
      },
    );
  }, [enabled]);
  useEffect(() => {
    controller.current!.cancel();
    setPlaying(false);
    setPhase("idle");
    if (!enabled || !live) return;
    debounce.current = setTimeout(run, 800);
    return () => {
      clearTimeout(debounce.current);
      controller.current!.cancel();
    };
  }, [identity, enabled, live, run]);
  useEffect(() => () => controller.current!.cancel(), []);
  useEffect(() => {
    try {
      localStorage.setItem("feedcode.visualizer.speed", String(speed));
    } catch {
      /* preferences are optional */
    }
  }, [speed]);
  const outdated =
    !!trace &&
    (trace.request.revision !== revision ||
      trace.request.inputId !== selection.inputId);
  const total = trace?.events.length ?? 0;
  useEffect(() => {
    if (!enabled || !playing || outdated || !total) return;
    const timer = setInterval(
      () =>
        setIndex((i) => {
          if (i >= total - 1) {
            setPlaying(false);
            return i;
          }
          return i + 1;
        }),
      700 / speed,
    );
    return () => clearInterval(timer);
  }, [enabled, playing, outdated, total, speed]);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) {
        clearTimeout(debounce.current);
        setPlaying(false);
        controller.current!.cancel();
        setPhase("idle");
      }
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  const status =
    selection.unavailable || language !== "javascript"
      ? "unsupported"
      : outdated
        ? "outdated"
        : phase === "analyzing" || phase === "running"
          ? phase
          : trace && trace.outcome !== "ready"
            ? trace.outcome
            : playing
              ? "playing"
              : trace && index === total - 1
                ? "completed"
                : trace && index > 0
                  ? "paused"
                  : trace
                    ? "ready"
                    : "idle";
  const seek = (i: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(total - 1, i)));
  };
  const selected = useMemo(() => trace?.events[index], [trace, index]);
  return {
    trace,
    status,
    live,
    setLive,
    index,
    playing,
    setPlaying,
    speed,
    setSpeed,
    run,
    seek,
    selected,
    outdated,
    total,
  };
}
