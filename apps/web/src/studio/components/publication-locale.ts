import { useSearchParams } from "react-router-dom";
import { useLanguage } from "../../i18n";
export function publicationLocale(
  lang: string | null,
  preference: "vi" | "en",
) {
  return lang === "vi" || lang === "en" ? lang : preference;
}
export function usePublicationLocale() {
  const [params] = useSearchParams();
  const { locale } = useLanguage();
  return publicationLocale(params.get("lang"), locale);
}
