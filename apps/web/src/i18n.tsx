import { useLocation, useNavigate, useInRouterContext } from "react-router-dom";
import {
  isPrivatePath,
  localeOf,
} from "../../../packages/domain/src/discovery/policy";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Locale, Text } from "../../../packages/domain/src/catalog";
import { readStoredLocale } from "./locale-preference";
const Context = createContext<{
  locale: Locale;
  toggle: () => void;
  t: (value: Text) => string;
}>({ locale: "en", toggle: () => {}, t: (x) => x.en });
export function LanguageProvider({ children }: { children: ReactNode }) {
  return useInRouterContext() ? (
    <RoutedLanguageProvider>{children}</RoutedLanguageProvider>
  ) : (
    <LanguageState>{children}</LanguageState>
  );
}
function RoutedLanguageProvider({ children }: { children: ReactNode }) {
  const location = useLocation(),
    navigate = useNavigate();
  return (
    <LanguageState location={location} navigate={navigate}>
      {children}
    </LanguageState>
  );
}
function LanguageState({
  children,
  location,
  navigate,
}: {
  children: ReactNode;
  location?: { pathname: string; search: string; hash: string };
  navigate?: ReturnType<typeof useNavigate>;
}) {
  const [preference, setPreference] = useState<Locale>(readStoredLocale);
  const query = new URLSearchParams(location?.search);
  const explicit = query.get("lang");
  const locale =
    explicit === "vi" || explicit === "en"
      ? explicit
      : !location || isPrivatePath(location.pathname)
        ? preference
        : localeOf(location.search);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <Context.Provider
      value={{
        locale,
        t: (x) => x[locale],
        toggle: () => {
          if (
            window.dispatchEvent(
              new Event("language:before-change", { cancelable: true }),
            )
          ) {
            const next = locale === "vi" ? "en" : "vi";
            setPreference(next);
            try {
              localStorage.setItem("satsuniccode.locale", next);
            } catch {
              /* Preference remains in memory. */
            }
            if (!location || !navigate) return;
            const params = new URLSearchParams(location.search);
            if (next === "vi") params.set("lang", "vi");
            else params.delete("lang");
            navigate({
              pathname: location.pathname,
              search: params.toString(),
              hash: location.hash,
            });
          }
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useLanguage = () => useContext(Context);
export const text = (vi: string, en: string): Text => ({ vi, en });
