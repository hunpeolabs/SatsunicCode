import {
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useState,
  type HTMLAttributes,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";
import type { Text } from "../../../../packages/domain/src/catalog";
import { useLanguage } from "../i18n";
import { loadingMessage } from "../loading-messages";
import "../loading.css";

const PendingParent = createContext(false);
type Variant = "page" | "component";
type Label = Text | string;

function LoadingOverlay({
  variant,
  label,
  id,
}: {
  variant: Variant;
  label: Label;
  id?: string;
}) {
  const { locale, t } = useLanguage();
  const [quiet, setQuiet] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setQuiet(true), 5000);
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const overlay = (
    <div
      className="loading-region__overlay"
      data-loading-scope={variant}
      data-loading-quiet={quiet || hidden}
    >
      <div className="loading-capsule" role="status" lang={locale} id={id}>
        <span className="loading-capsule__track" aria-hidden="true">
          <span />
        </span>
        <span>{typeof label === "string" ? label : t(label)}</span>
      </div>
    </div>
  );
  return variant === "page" && typeof document !== "undefined"
    ? createPortal(overlay, document.body)
    : overlay;
}

/** Own the actual DOM container, preserving its tag, layout, keys and children. */
export function LoadingRegion({
  loading,
  variant = "component",
  label = loadingMessage,
  statusId,
  children,
}: {
  loading: boolean;
  variant?: Variant;
  label?: Label;
  statusId?: string;
  children: ReactElement<HTMLAttributes<HTMLElement>>;
}) {
  const parent = useContext(PendingParent);
  const active = loading && !parent;
  return cloneElement(children, {
    className: [children.props.className, "loading-region"]
      .filter(Boolean)
      .join(" "),
    "data-loading": active ? "true" : undefined,
    "data-loading-variant": variant,
    children: (
      <>
        <PendingParent.Provider value={parent || loading}>
          {children.props.children}
        </PendingParent.Provider>
        {active && (
          <LoadingOverlay variant={variant} label={label} id={statusId} />
        )}
      </>
    ),
  } as HTMLAttributes<HTMLElement>);
}

/** A waiting surface for reads with no content yet; errors remain caller-owned. */
export function LoadingState({
  variant = "component",
  label = loadingMessage,
  className,
  id,
}: {
  variant?: Variant;
  label?: Label;
  className?: string;
  id?: string;
}) {
  if (useContext(PendingParent)) return null;
  return (
    <LoadingRegion loading variant={variant} label={label} statusId={id}>
      <div className={["loading-state", className].filter(Boolean).join(" ")} />
    </LoadingRegion>
  );
}
