import { useEffect } from "react";
import { useBlocker } from "react-router-dom";
import { useWords } from "../ui";
/** Keep local form input until the user saves it or confirms leaving. */
export function useUnsaved(dirty: boolean) {
  const { w } = useWords(),
    blocker = useBlocker(dirty);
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
      )
        event.preventDefault();
    };
    window.addEventListener("language:before-change", beforeLanguageChange);
    return () =>
      window.removeEventListener(
        "language:before-change",
        beforeLanguageChange,
      );
  }, [dirty, w]);
  useEffect(() => {
    if (blocker.state === "blocked") {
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
    }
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
