// Local test entry only: actual product components, synthetic emulator identity, provider/RPC intercepted by test.
import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  LanguageProvider,
  useLanguage,
  text,
} from "../../../../apps/web/src/i18n";
import { ToastProvider } from "../../../../apps/web/src/hooks/useToastNotice";
import { SessionProvider, useSession } from "../../../../apps/web/src/session";
import { ReviewForm } from "../../../../apps/web/src/features/community/Forms";
import type {
  Company,
  Contribution,
} from "../../../../packages/contracts/src/community";
import { createSyntheticIdentity } from "../emulator-identity";
import "../../../../apps/web/src/styles.css";
const company = {
  id: "recaptcha-s1-ui-company",
  name: "Synthetic UI company",
  country: "VN",
  industry: "Software",
  publicationState: "PUBLISHED",
} as Company;
const existing = {
  id: "recaptcha-s1-ui-review",
  kind: "review",
  revision: 0,
  status: "DRAFT",
  input: {
    companyId: company.id,
    kind: "EMPLOYEE",
    employment: "CURRENT",
    role: "Engineering",
    year: new Date().getUTCFullYear(),
    rating: 4,
    cultureRating: 4,
    growthRating: 4,
    headline: "Synthetic draft is preserved",
    pros: "Helpful knowledge sharing",
    cons: "Planning could be clearer",
    acknowledged: true,
  },
} as Contribution;
function Harness() {
  const [open, setOpen] = useState(false),
    [saved, setSaved] = useState(0),
    user = useSession(),
    { locale, t, toggle } = useLanguage();
  return (
    <main style={{ padding: 24, maxWidth: 1000, margin: "auto" }}>
      <h1>Feedcode</h1>
      <p>Local S1 test · Fake provider responses, no Google assessment.</p>
      <button type="button" onClick={toggle}>
        Change language
      </button>
      <button
        type="button"
        onClick={() => {
          document.body.dataset.theme =
            document.body.dataset.theme === "dark" ? "light" : "dark";
        }}
      >
        Change theme
      </button>
      <button type="button" disabled={!user} onClick={() => setOpen(true)}>
        {t(text("Mở đánh giá", "Open review"))}
      </button>
      <output aria-label="Committed receipt count">{saved}</output>
      <p data-locale={locale}>
        {user ? "Synthetic learner ready" : "Connecting local identity"}
      </p>
      <ReviewForm
        company={company}
        existing={existing}
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => setSaved((x) => x + 1)}
      />
    </main>
  );
}
const email = new URLSearchParams(location.search).get("fixtureEmail");
if (!email || !/^recaptcha-s1-ui-[a-zA-Z0-9-]+@example\.test$/.test(email))
  throw new Error("Named synthetic fixture required");
await createSyntheticIdentity(email);
createRoot(document.getElementById("root")!).render(
  <LanguageProvider>
    <ToastProvider>
      <SessionProvider>
        <Harness />
      </SessionProvider>
    </ToastProvider>
  </LanguageProvider>,
);
