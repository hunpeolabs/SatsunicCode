import {
  Link,
  NavLink,
  useResolvedPath,
  type LinkProps,
  type NavLinkProps,
} from "react-router-dom";
import { useLanguage } from "../i18n";
import {
  isPrivatePath,
  validPath,
} from "../../../../packages/domain/src/discovery/policy";
function useLocalizedTo(props: LinkProps) {
  const resolved = useResolvedPath(props.to, { relative: props.relative });
  const { locale } = useLanguage();
  const params = new URLSearchParams(resolved.search);
  if (
    locale !== "vi" ||
    !validPath(resolved.pathname) ||
    isPrivatePath(resolved.pathname) ||
    params.has("lang")
  )
    return props.to;
  params.set("lang", "vi");
  return { ...resolved, search: `?${params}` };
}
export function LocaleLink(props: LinkProps) {
  const to = useLocalizedTo(props);
  return <Link {...props} to={to} />;
}
export function LocaleNavLink(props: NavLinkProps) {
  const to = useLocalizedTo(props as LinkProps);
  return <NavLink {...props} to={to} />;
}
