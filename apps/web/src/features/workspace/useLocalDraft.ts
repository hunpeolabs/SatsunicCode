import { useEffect, useRef, useState } from "react";
import {
  parseDraft,
  readDeviceDraft,
  rememberDeviceDraft,
  invalidateDeviceDraft,
} from "./drafts";
export function useLocalDraft(key: string, starter: string) {
  const initial = useRef<{
    source: string;
    revision: number;
    savedSource: string | null;
    blocked: boolean;
    recovered: boolean;
    hasStored: boolean;
    conflicting: boolean;
  } | null>(null);
  if (!initial.current) {
    const { saved, recovery, blocked } = readDeviceDraft(key);
    initial.current = {
      source: recovery?.source ?? saved?.source ?? starter,
      revision: saved?.revision ?? -1,
      savedSource: saved?.source ?? null,
      blocked,
      recovered: !!recovery && recovery.source !== saved?.source,
      conflicting:
        !!recovery &&
        !!saved &&
        recovery.source !== saved.source &&
        saved.revision >= recovery.revision,
      hasStored: !!(saved || recovery),
    };
  }

  const [source, setSource] = useState(initial.current.source);
  const [state, setState] = useState<
    "saved" | "changed" | "error" | "conflict" | "limit"
  >(
    initial.current.blocked
      ? "error"
      : initial.current.conflicting
        ? "conflict"
        : initial.current.recovered || !initial.current.hasStored
          ? "changed"
          : "saved",
  );
  const revision = useRef(initial.current.revision);
  const savedSource = useRef(initial.current.savedSource);
  const current = useRef(source);
  const dirty = useRef(initial.current.recovered || !initial.current.hasStored);
  const conflict = useRef(initial.current.conflicting);
  const backup = useRef<string | null>(null);
  function persist() {
    if (!dirty.current || conflict.current) return;
    try {
      const existing = parseDraft(localStorage.getItem(key));
      if (
        (existing?.revision ?? -1) !== revision.current ||
        (existing?.source ?? null) !== savedSource.current
      ) {
        invalidateDeviceDraft(key);
        conflict.current = true;
        setState("conflict");
        return;
      }
      const next = {
        source: current.current,
        revision: revision.current + 1,
        updatedAt: Date.now(),
      };
      localStorage.setItem(key, JSON.stringify(next));
      rememberDeviceDraft(key, next, true);
      revision.current = next.revision;
      savedSource.current = next.source;
      dirty.current = false;
      // Keep this tab's recovery copy: localStorage comparison is not atomic across tabs.
      setState("saved");
    } catch {
      setState("error");
    }
  }
  function edit(value: string) {
    if (value.length > 100000) return false;
    if (
      !rememberDeviceDraft(key, {
        source: value,
        revision: revision.current + 1,
        updatedAt: Date.now(),
      })
    ) {
      setState("limit");
      return false;
    }
    current.current = value;
    dirty.current = true;
    setSource(value);
    try {
      sessionStorage.setItem(
        `${key}:recovery`,
        JSON.stringify({
          source: value,
          revision: revision.current + 1,
          updatedAt: Date.now(),
        }),
      );
      setState(conflict.current ? "conflict" : "changed");
    } catch {
      setState("error");
    }
    return true;
  }
  function reload() {
    try {
      const latest = parseDraft(localStorage.getItem(key));
      sessionStorage.removeItem(`${key}:recovery`);
      backup.current = current.current;
      current.current = latest?.source ?? starter;
      revision.current = latest?.revision ?? -1;
      savedSource.current = latest?.source ?? null;
      dirty.current = !latest;
      conflict.current = false;
      rememberDeviceDraft(
        key,
        {
          source: current.current,
          revision: Math.max(0, revision.current),
          updatedAt: Date.now(),
        },
        !!latest,
      );
      setSource(current.current);
      setState(latest ? "saved" : "changed");
      if (!latest) persist();
    } catch {
      setState("error");
    }
  }
  function replace(value: string) {
    const previous = current.current;
    if (!edit(value)) return false;
    backup.current = previous;
    return true;
  }
  function reset() {
    return replace(starter);
  }
  function undo() {
    if (backup.current !== null) {
      const previous = backup.current;
      if (edit(previous)) backup.current = null;
    }
  }
  useEffect(() => {
    const timer = window.setTimeout(persist, 750);
    return () => window.clearTimeout(timer);
  }, [source, key]);
  useEffect(() => {
    function external(e: StorageEvent) {
      if (
        (e.key === key || e.key === null) &&
        ((parseDraft(e.newValue)?.revision ?? -1) !== revision.current ||
          parseDraft(e.newValue)?.source !== current.current)
      ) {
        invalidateDeviceDraft(key);
        conflict.current = true;
        setState("conflict");
      }
    }
    function beforeUnload(e: BeforeUnloadEvent) {
      persist();
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    function pageHide() {
      persist();
    }
    window.addEventListener("storage", external);
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("pagehide", pageHide);
    return () => {
      persist();
      window.removeEventListener("storage", external);
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("pagehide", pageHide);
    };
  }, [key]);
  return {
    source,
    edit,
    state,
    persist,
    reload,
    reset,
    replace,
    undo,
    hasStored: initial.current.hasStored,
    canUndo: backup.current !== null,
  };
}
