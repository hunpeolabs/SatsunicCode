// Fixed diagnostics only: never expose arbitrary child output, command text or credentials.
export function classifyFirebaseFailure(error, scope) {
  const allowed = new Set([
    "functions",
    "firestore:rules",
    "storage",
    "database",
    "hosting",
  ]);
  const component = allowed.has(scope)
    ? scope.replace(":", "_").toUpperCase()
    : "UNRECOGNIZED";
  const text =
    String(error?.stdout ?? "").slice(0, 65536) +
    "\n" +
    String(error?.stderr ?? "").slice(0, 65536);
  const permission = [
    "firebaserules.rulesets.test",
    "firebaserules.rulesets.create",
    "firebaserules.releases.update",
    "firebasedatabase.instances.update",
    "firebasehosting.sites.update",
  ].find((p) => text.includes(p));
  const status = text.match(
    /(?:HTTP(?: Error:)?|status(?: code)?[=: ]|returned)\s*([45][0-9]{2})\b/i,
  )?.[1];
  const kind =
    error?.killed || error?.signal
      ? "CHILD_TERMINATED"
      : /MODULE_NOT_FOUND|Cannot find module/.test(text)
        ? "MODULE_UNAVAILABLE"
        : /permission.denied|not have permission|missing.*permissions|403/i.test(
              text,
            )
          ? "PERMISSION_DENIED"
          : /authentication|401|invalid.grant/i.test(text)
            ? "AUTHENTICATION_FAILED"
            : /compilation errors?|Error compiling rules|Syntax error in database rules/i.test(
                  text,
                )
              ? "RULES_COMPILATION_FAILED"
              : "CHILD_FAILED";
  const exit =
    Number.isInteger(error?.code) && error.code >= 0 && error.code <= 255
      ? "_EXIT_" + error.code
      : "";
  return `FIREBASE_${component}_${kind}${exit}${status ? "_HTTP_" + status : ""}${permission ? "_" + permission.replaceAll(".", "_").toUpperCase() : ""}`;
}
