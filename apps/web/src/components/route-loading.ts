import { useCallback, useSyncExternalStore } from "react";

/** Tracks only explicitly registered route imports, independently of data requests. */
export function createRouteLoading() {
  const pending = new Map<string, number>();
  const listeners = new Set<() => void>();
  let scheduled = false;
  const notify = () => {
    if (scheduled) return;
    scheduled = true;
    // React.lazy calls its loader during render; notify after that render yields.
    queueMicrotask(() => {
      scheduled = false;
      listeners.forEach((listener) => listener());
    });
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    isPending(pathname: string) {
      return (pending.get(pathname) ?? 0) > 0;
    },
    async load<T>(pathname: string, load: () => Promise<T>): Promise<T> {
      pending.set(pathname, (pending.get(pathname) ?? 0) + 1);
      notify();
      try {
        return await load();
      } finally {
        const remaining = (pending.get(pathname) ?? 1) - 1;
        if (remaining) pending.set(pathname, remaining);
        else pending.delete(pathname);
        notify();
      }
    },
  };
}

type RouterLocation = {
  state: { location: { pathname: string } };
  subscribe: (listener: () => void) => () => void;
};
export function useRouteLoading(
  router: RouterLocation,
  chunks: ReturnType<typeof createRouteLoading>,
) {
  const subscribe = useCallback(
    (listener: () => void) => {
      const offChunks = chunks.subscribe(listener);
      const offRouter = router.subscribe(listener);
      return () => {
        offChunks();
        offRouter();
      };
    },
    [router, chunks],
  );
  return useSyncExternalStore(
    subscribe,
    () => chunks.isPending(router.state.location.pathname),
    () => false,
  );
}
