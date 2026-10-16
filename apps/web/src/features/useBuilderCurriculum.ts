import { useEffect, useState, useRef } from "react";
import { doc, getDoc } from "firebase/firestore/lite";
import { litePublicDb } from "../firebase";
import { bundledCurriculum } from "../../../../content/original/ai-builder/cms";
import {
  curriculumPublication,
  type CurriculumPublication,
} from "../../../../packages/domain/src/studio-curriculum";
let request: Promise<CurriculumPublication | null> | undefined;
let requestedAt = 0;
export function readBuilderPublication(refresh = false) {
  // Coalesce the reader and development SEO read; revisit a new route with fresh data.
  if (!request || refresh || Date.now() - requestedAt > 30000) {
    requestedAt = Date.now();
    const next = getDoc(doc(litePublicDb, "publicCurricula", "ai-builder"))
      .then((snapshot) =>
        snapshot.exists() ? curriculumPublication.parse(snapshot.data()) : null,
      )
      .catch((error) => {
        if (request === next) request = undefined;
        throw error;
      });
    request = next;
  }
  return request;
}
/** One bounded read per mount/retry; an active lesson keeps its original snapshot. */
export function useBuilderCurriculum(lessonOpen: boolean) {
  const initialRead = useRef(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [publication, setPublication] = useState<CurriculumPublication>();
  const [pending, setPending] = useState<CurriculumPublication>();
  const [status, setStatus] = useState<
    "loading" | "bundled" | "published" | "unavailable"
  >("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus("loading");
    const timer = setTimeout(() => {
      if (active) {
        active = false;
        initialRead.current = false;
        setInitialLoading(false);
        setStatus("unavailable");
      }
    }, 5000);
    void readBuilderPublication(retry > 0)
      .then((value) => {
        if (!active) return;
        if (!value) {
          initialRead.current = false;
          setInitialLoading(false);
          setStatus("bundled");
          return;
        }
        if (initialRead.current) setPublication(value);
        initialRead.current = false;
        setInitialLoading(false);
        setPending(value);
        setStatus("published");
      })
      .catch(() => {
        if (active) {
          initialRead.current = false;
          setInitialLoading(false);
          setStatus("unavailable");
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [retry]);
  useEffect(() => {
    if (!lessonOpen && pending) setPublication(pending);
  }, [lessonOpen, pending]);
  return {
    curriculum: publication?.input ?? bundledCurriculum,
    revision: publication?.revision ?? 0,
    status,
    initialLoading,
    useBundled: () => {
      initialRead.current = false;
      setInitialLoading(false);
    },
    retry: () => setRetry((n) => n + 1),
    updatePending: pending && pending.revision !== publication?.revision,
  };
}
