import { LocaleLink as Link } from "../seo/LocaleLink";
import { useResolvedPath, type LinkProps } from "react-router-dom";

/** Practice stays directly addressable, but is no longer a navigation destination. */
export function isPracticePath(pathname: string): boolean {
  const path = pathname.split(/[?#]/, 1)[0] ?? "";
  try {
    return /^\/practice(?:\/|$)/i.test(decodeURIComponent(path));
  } catch {
    return /^\/practice(?:\/|$)/i.test(path);
  }
}

/** Preserve descriptive titles; omit action-only controls for Practice destinations. */
export function NavigationLink({ children, ...props }: LinkProps) {
  const resolved = useResolvedPath(props.to, { relative: props.relative });
  if (isPracticePath(resolved.pathname)) {
    if (props.className?.split(/\s+/).includes("button")) return null;
    return <span className={props.className}>{children}</span>;
  }
  return <Link {...props}>{children}</Link>;
}
