import {
  isPrivatePath,
  localeOf,
} from "../../../packages/domain/src/discovery/policy";
import type { Locale } from "../../../packages/domain/src/catalog";

export function readLocalePreference(): Locale {
  if (typeof window !== "undefined" && !isPrivatePath(window.location.pathname))
    return localeOf(window.location.search);
  return readStoredLocale();
}
export function readStoredLocale(): Locale {
  try {
    return localStorage.getItem("satsuniccode.locale") === "vi" ? "vi" : "en";
  } catch {
    return "en";
  }
}
