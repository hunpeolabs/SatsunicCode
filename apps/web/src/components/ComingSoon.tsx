import { text, useLanguage } from "../i18n";
import styles from "./ComingSoon.module.css";

export default function ComingSoon({
  variant = "page",
}: {
  variant?: "page" | "panel";
}) {
  const { t } = useLanguage();
  const Heading = variant === "panel" ? "h2" : "h1";
  return (
    <section
      className={`${styles.placeholder}${variant === "panel" ? ` ${styles.panel}` : ""}`}
    >
      <svg
        className={styles.robot}
        viewBox="0 0 128 128"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <ellipse cx="64" cy="117" rx="32" ry="4" fill="currentColor" opacity=".08" />
        <path d="M64 30V18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <circle cx="64" cy="13" r="6" fill="var(--accent)" />
        <rect x="13" y="51" width="12" height="24" rx="6" fill="var(--accent)" />
        <rect x="103" y="51" width="12" height="24" rx="6" fill="var(--accent)" />
        <rect x="24" y="31" width="80" height="65" rx="24" fill="var(--surface)" stroke="currentColor" strokeWidth="3" />
        <rect x="33" y="42" width="62" height="40" rx="16" fill="currentColor" />
        <path d="M45 58Q49 51 53 58M75 58Q79 51 83 58" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
        <path d="M57 67Q64 73 71 67" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
        <rect x="46" y="98" width="36" height="12" rx="6" fill="var(--accent)" />
        <circle cx="64" cy="104" r="2" fill="var(--accent-ink)" />
      </svg>
      <Heading className={styles.title}>{t(text("Sắp ra mắt...", "Coming soon..."))}</Heading>
    </section>
  );
}
