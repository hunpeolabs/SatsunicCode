import { useCallback, useEffect, useRef } from "react";
import { useBlocker, useLocation, type BlockerFunction } from "react-router-dom";
import { useWords } from "../ui";
/** Keep local form input until the user saves it or confirms leaving. */
export function useUnsaved(dirty: boolean) {
  const { w, en } = useWords(),
    location = useLocation();
  const languageNavigation = useRef<{
    fromKey: string;
    pathname: string;
    search: string;
    hash: string;
  } | null>(null);
  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) => {
      const approved = languageNavigation.current;
      languageNavigation.current = null;
      if (
        approved &&
        currentLocation.key === approved.fromKey &&
        nextLocation.pathname === approved.pathname &&
        nextLocation.search === approved.search &&
        nextLocation.hash === approved.hash
      )
        return false;
      return dirty;
    },
    [dirty],
  );
  const blocker = useBlocker(shouldBlock);
  const confirmedNavigation = useRef<string | null>(null);
  useEffect(() => {
    const beforeLanguageChange = (event: Event) => {
      if (!dirty || event.defaultPrevented) return;
      // One confirmation covers all dirty forms on the current page.
      event.stopImmediatePropagation();
      if (
        !window.confirm(
          w(
            "Phần đang sửa chưa được lưu. Đổi ngôn ngữ?",
            "Your edits have not been saved. Change language?",
          ),
        )
      ) {
        event.preventDefault();
        return;
      }
      // The locale event and its synchronous router navigation are one decision.
      const params = new URLSearchParams(location.search);
      if (en) params.set("lang", "vi");
      else params.delete("lang");
      const search = params.toString();
      const approved = {
        fromKey: location.key,
        pathname: location.pathname,
        search: search ? `?${search}` : "",
        hash: location.hash,
      };
      languageNavigation.current = approved;
      // Never leave permission behind if another listener cancels navigation.
      queueMicrotask(() => {
        if (languageNavigation.current === approved)
          languageNavigation.current = null;
      });
    };
    window.addEventListener("language:before-change", beforeLanguageChange);
    return () =>
      window.removeEventListener(
        "language:before-change",
        beforeLanguageChange,
      );
  }, [dirty, en, location, w]);
  useEffect(() => {
    if (blocker.state === "blocked") {
      // A pending route can render again before proceed/reset takes effect.
      if (confirmedNavigation.current === blocker.location.key) return;
      confirmedNavigation.current = blocker.location.key;
      if (
        window.confirm(
          w(
            "Phần đang sửa chưa được lưu. Rời trang?",
            "Your edits have not been saved. Leave this page?",
          ),
        )
      )
        blocker.proceed();
      else blocker.reset();
    } else confirmedNavigation.current = null;
  }, [blocker, w]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
}
