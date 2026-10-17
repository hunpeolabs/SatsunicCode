import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../../session";
import { auth } from "../../firebase";
import { accountRead, accountReadDenied } from "./account-read";

export function useLearnerData<T>(loader: () => Promise<T>, reliable = false) {
  const user = useSession(),
    uid = user && !user.isAnonymous ? user.uid : null;
  const [state, setState] = useState<{
    uid: string | null;
    data: T | null;
    error: unknown;
    loading: boolean;
  }>({ uid, data: null, error: null, loading: !!uid });
  const version = useRef(0),
    loaderRef = useRef(loader);
  const pending = useRef<{ uid: string; promise: Promise<boolean> } | null>(
    null,
  );
  loaderRef.current = loader;
  const reload = useCallback((): Promise<boolean> => {
    if (!uid) return Promise.resolve(false);
    if (reliable && pending.current?.uid === uid)
      return pending.current.promise;
    const run = async () => {
      const request = ++version.current;
      setState((old) => ({
        uid,
        data: old.uid === uid ? old.data : null,
        error: null,
        loading: true,
      }));
      try {
        const data = await (reliable
          ? accountRead(() => loaderRef.current())
          : loaderRef.current());
        if (request === version.current && auth.currentUser?.uid === uid) {
          setState({ uid, data, error: null, loading: false });
          return true;
        }
      } catch (error) {
        if (request === version.current && auth.currentUser?.uid === uid)
          setState((old) => ({
            ...old,
            data: reliable && accountReadDenied(error) ? null : old.data,
            error,
            loading: false,
          }));
      }
      return false;
    };
    const promise = run();
    pending.current = { uid, promise };
    void promise.finally(() => {
      if (pending.current?.promise === promise) pending.current = null;
    });
    return promise;
  }, [uid, reliable]);
  useEffect(() => {
    let active = true;
    // Do not dispatch a reliable read for an effect already cleaned up.
    // Strict Mode replays mount effects before this microtask runs.
    if (reliable) {
      void Promise.resolve().then(() => {
        if (active) void reload();
      });
    } else void reload();
    const changed = async (event: Event) => {
      if ((event as CustomEvent).detail !== uid) return;
      // A successful write may arrive during an older read. Refresh after it,
      // without starting duplicate concurrent reads or losing the write event.
      if (reliable && pending.current) await pending.current.promise;
      if (active) void reload();
    };
    window.addEventListener("learner:changed", changed);
    window.addEventListener("focus", reload);
    return () => {
      active = false;
      version.current++;
      pending.current = null;
      window.removeEventListener("learner:changed", changed);
      window.removeEventListener("focus", reload);
    };
  }, [uid, reload, reliable]);
  return {
    data: state.uid === uid ? state.data : null,
    error: state.uid === uid ? state.error : null,
    loading: state.uid !== uid || state.loading,
    reload,
  };
}
