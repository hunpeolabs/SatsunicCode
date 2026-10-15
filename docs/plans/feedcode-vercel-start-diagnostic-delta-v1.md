# Feedcode START diagnostic delta v1

Purpose: improve the existing operator-only safe error evidence after actual R5 START HTTP400. This plan does not select an image fix or authorize a paid retry. Frozen54 inputs stay untouched until root/CI explicitly release them.

## Verified contract and limit

Pinned SDK3.8.0 sends the source-matched command body; APIError retains response.status and unvalidated json/text/message. The server's private400 mapping is not present in SDK source. Public Vercel custom-image documentation does not prove which sudo/user prerequisites are mandatory. R5's unknown code and raw body were intentionally discarded, so this delta cannot recover that historical error or justify guessing an image change.

## Minimal implementation after source lane release

Extend the existing classifier and first non-OK HTTP capture; no extra requests, credentials, SDK methods, runner commands or retries. Always preserve the first rejected HTTP observation before the SDK can attempt a replay denied by the existing fence.

Input is only the already buffered response, maximum1MiB from the existing transport. Read json.error.code/message through own data-property descriptors; never invoke arbitrary getters, coercion, toString or nested prototypes. Reject arrays/non-plain objects. Only inspect a string code<=64 ASCII lower snake-case characters and string message<=4096 characters. Oversize or malformed values produce fixed UNKNOWN hints without copying values.

Output keeps current category/HTTP status/finite allowlisted code and may add:

- `providerCodeHash`: SHA256 of the namespace `feedcode-provider-error-code-v1` plus LF plus the bounded eligible code. Never hash/store provider message or body. The hash is only an equality aid for a later verified official code; it proves no root cause. Do not hash JWT/URL/email/whitespace/uppercase/mixed-character token-like codes.
- `causeHint`: exactly one enum: `MISSING_SUDO_EXECUTABLE`, `MISSING_SERVICE_USER`, `MISSING_COMMAND_EXECUTABLE`, `INVALID_WORKING_DIRECTORY`, `REQUEST_VALIDATION`, `AMBIGUOUS`, `UNCLASSIFIED`.
- `hintAuthority`: fixed `UNTRUSTED_PROVIDER_TEXT_PATTERN_NOT_CONFIRMED_CAUSE` whenever a hint is emitted.

Map an exact finite reviewed code dictionary and narrowly reviewed error-message patterns only. Missing sudo requires both a token-bounded sudo executable reference and a specific executable lookup failure phrase; seeing the word sudo alone does not classify. User hint requires an explicit user lookup failure, cwd hint an explicit working-directory lookup failure. Reject conflicting matches as AMBIGUOUS. Generic400/unknown code alone stays UNCLASSIFIED. A message containing a secret-like suffix may still match an ordinary error phrase, but only the fixed enum is emitted; no substring is retained. These hints never change execution authority or select a fix automatically.

## Impact and controls

Only operator result metadata changes. No learner API/UI strings, source payload, grading, durable money/capacity semantics, worker routing or image/profile changes. Existing cleanup executes after failure; full holds remain. Maintain old R5 proof/source bytes and create a new source seal and fresh packet for any independently approved later case. No SDK/image/base/UID/sudo configuration changes are included.

## Validation and handoff

Tests cover fixed valid messages/codes, sudo mentioned without executable failure, unrelated executable failures, unknown400, schema200, conflicting hints, HTTP500 then blocked SDK retry, secret-bearing message/code, getters/proxies/prototype fields, arrays/null/oversize/unicode/JWT/URL/email input, immutable sanitized output, cleanupACK and untouched money/input fences. Run targeted source-pinned SDK synthetic HTTP tests and root/Functions noEmit; review output JSON for raw input exclusion. Review current complete source diff, archive previous seal, make new seal, and freeze before CI intake.

Review outcome remains scoped-only. A hint is not confirmed provider cause, real code execution or production qualification. If no static hint resolves the problem, seek authorized provider diagnostic assistance instead of blind repeat spending or weakening isolation.
