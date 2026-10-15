import RecoverableCodeEditor from "../../../../apps/web/src/features/workspace/RecoverableCodeEditor";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { LanguageProvider, useLanguage } from "../../../../apps/web/src/i18n";
import {
  LoadingRegion,
  LoadingState,
} from "../../../../apps/web/src/components/LoadingRegion";
import Brand from "../../../../apps/web/src/components/Brand";
import "../../../../apps/web/src/styles.css";
import "./style.css";

function Fixture() {
  const { toggle } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [dark, setDark] = useState(true);
  const [error, setError] = useState(false);
  const [editor, setEditor] = useState(false);
  const [draft, setDraft] = useState("draft retained");
  useEffect(() => {
    document.body.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <main className="loading-fixture">
      <header>
        <Brand />
        <span>Loading validation · synthetic content</span>
      </header>
      <nav aria-label="Validation controls">
        <button onClick={toggle}>Language</button>
        <button onClick={() => setDark((x) => !x)}>Theme</button>
        <button onClick={() => setPage((x) => !x)}>Scope</button>
        <button
          onClick={() => {
            setError(false);
            setLoading((x) => !x);
          }}
        >
          Pending
        </button>
        <button
          onClick={() => {
            setError(true);
            setLoading(false);
          }}
        >
          Fail read
        </button>
        <button onClick={() => setMounted((x) => !x)}>Mount</button>
        <button onClick={() => setEditor((x) => !x)}>Editor</button>
      </nav>
      <div className="loading-fixture__layout">
        {editor ? (
          <section className="loading-fixture__card">
            <RecoverableCodeEditor
              value={draft}
              language="javascript"
              onChange={(value) => setDraft(value ?? "")}
              readOnly={false}
            />
          </section>
        ) : (
          mounted && (
            <LoadingRegion
              loading={loading && !error}
              variant={page ? "page" : "component"}
            >
              <section className="loading-fixture__card" data-testid="region">
                <h1>Feedcode</h1>
                <p data-testid="blur-content">Learn with direction.</p>
                {error && <p role="alert">Read unavailable. Retry.</p>}
                <LoadingRegion loading={loading}>
                  <div data-testid="nested">
                    {loading && !error && <LoadingState />}
                  </div>
                </LoadingRegion>
              </section>
            </LoadingRegion>
          )
        )}
        <aside className="loading-fixture__card" data-testid="independent">
          <h2>Your code</h2>
          <label>
            Draft
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <button onClick={() => setLoading(false)}>Cancel</button>
        </aside>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LanguageProvider>
      <Fixture />
    </LanguageProvider>
  </StrictMode>,
);
