import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../../session";
import { auth } from "../../firebase";

export function useLearnerData<T>(loader: () => Promise<T>) {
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
  loaderRef.current = loader;
  const reload = useCallback(async () => {
    const request = ++version.current;
    if (!uid) return false;
    setState((old) => ({
      uid,
      data: old.uid === uid ? old.data : null,
      error: null,
      loading: true,
    }));
    try {
      const data = await loaderRef.current();
      if (request === version.current && auth.currentUser?.uid === uid) {
        setState({ uid, data, error: null, loading: false });
        return true;
      }
    } catch (error) {
      if (request === version.current && auth.currentUser?.uid === uid)
        setState((old) => ({ ...old, error, loading: false }));
    }
    return false;
  }, [uid]);
  useEffect(() => {
    void reload();
    const changed = (event: Event) => {
      if ((event as CustomEvent).detail === uid) void reload();
    };
    window.addEventListener("learner:changed", changed);
    window.addEventListener("focus", reload);
    return () => {
      version.current++;
      window.removeEventListener("learner:changed", changed);
      window.removeEventListener("focus", reload);
    };
  }, [uid, reload]);
  return {
    data: state.uid === uid ? state.data : null,
    error: state.uid === uid ? state.error : null,
    loading: state.uid !== uid || state.loading,
    reload,
  };
}
