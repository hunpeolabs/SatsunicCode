import { mkdtemp, chmod, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { request as httpsRequest } from "node:https";
import { assert } from "./core.mjs";

const TEAM = "team_dtLGNjdUdVHnPLE22vOJlugW";
const CLIENT = "cl_inrfNy8noLlhRrGbPEm0z47woXNcJVZ0";
const REPOSITORY = "phamhungptithcm/SatsunicCode";
const API = "https://api.vercel.com/login/oauth/token";
const REGISTRY = "vcr.vercel.com";
export const VCR_POLICY_ID = "pol_91cd3825-85da-4c51-9992-0648a18eb42a";
export const VCR_AUDIENCE =
  "https://vercel.com/hunpeolabs/feedcode-dsa/release-registry";

// Standard TLS client only: no bundled undici, WebSocket or retry interceptor.
function requestHttps(url, options) {
  return new Promise((resolve, reject) => {
    const body = options.body?.toString();
    const req = httpsRequest(
      url,
      {
        method: options.method ?? "GET",
        signal: options.signal,
        headers: {
          ...options.headers,
          ...(body === undefined
            ? {}
            : {
                "Content-Type": "application/x-www-form-urlencoded",
                "Content-Length": Buffer.byteLength(body),
              }),
        },
      },
      (response) =>
        resolve({
          status: response.statusCode,
          ok: response.statusCode >= 200 && response.statusCode < 300,
          headers: { get: (name) => response.headers[name.toLowerCase()] },
          body: response,
        }),
    );
    req.once("error", reject);
    req.end(body);
  });
}

export const OAUTH_FAILURE_CODES = Object.freeze(["invalid_request", "invalid_grant", "access_denied", "unauthorized_client", "invalid_client", "unsupported_grant_type", "invalid_scope", "server_error", "temporarily_unavailable", "UNKNOWN"]);
export const OAUTH_DESCRIPTION_HINTS = Object.freeze(["POLICY","SUBJECT","AUDIENCE","ISSUER","TEAM","CLIENT","TOKEN","PERMISSION"]);
export function oauthDescriptionHints(text) {
 if (typeof text !== "string" || text.length > 4096) return [];
 const words = {POLICY:/\bpolic(?:y|ies)\b/i,SUBJECT:/\bsubject\b/i,AUDIENCE:/\baudience\b/i,ISSUER:/\bissuer\b/i,TEAM:/\bteam\b/i,CLIENT:/\bclient\b/i,TOKEN:/\btoken\b/i,PERMISSION:/\bpermissions?\b/i};
 return OAUTH_DESCRIPTION_HINTS.filter(key => words[key].test(text));
}
export function githubClaimChecks(token) {
 try {
  if (typeof token !== "string" || token.length > 16384 || token.split(".").length !== 3) return undefined;
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  if (!claims || typeof claims !== "object" || Array.isArray(claims)) return undefined;
  return Object.freeze({ issuer: claims.iss === "https://token.actions.githubusercontent.com", audience: claims.aud === VCR_AUDIENCE, repository: claims.repository === REPOSITORY, repositoryOwner: claims.repository_owner === "phamhungptithcm", ref: claims.ref === "refs/heads/main", workflowRef: claims.workflow_ref === `${REPOSITORY}/.github/workflows/release.yml@refs/heads/main`, productionSubject: claims.sub === `repo:${REPOSITORY}:environment:production`, immutableProductionSubject: claims.sub === "repo:phamhungptithcm@32831453/SatsunicCode@1403508327:environment:production", productionEnvironment: claims.environment === "production" });
 } catch { return undefined; }
}
async function boundedJson(response, onFailureCode) {
  try {
    assert(
      response.headers.get("content-type")?.includes("application/json"),
      "VCR_AUTH_CONTENT_TYPE",
    );
    let size = 0;
    const chunks = [];
    for await (const chunk of response.body ?? []) {
      size += chunk.byteLength;
      assert(size <= 16384, "VCR_AUTH_RESPONSE_TOO_LARGE");
      chunks.push(chunk);
    }
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!response.ok) { onFailureCode?.(OAUTH_FAILURE_CODES.includes(value?.error) ? value.error : "UNKNOWN", oauthDescriptionHints(value?.error_description)); throw Error("VCR_AUTH_HTTP_FAILED"); }
    return value;
  } finally {
    response.body?.destroy?.();
  }
}

async function docker(args, input, directory) {
  await new Promise((resolve, reject) => {
    const child = spawn("docker", args, {
      env: { ...process.env, DOCKER_CONFIG: directory },
      stdio: ["pipe", "ignore", "ignore"],
      timeout: 30000,
    });
    child.once("error", () => reject(Error("VCR_DOCKER_FAILED")));
    child.once("close", (code) =>
      code === 0 ? resolve() : reject(Error("VCR_DOCKER_FAILED")),
    );
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}

/** Authentication only. The caller must separately admit any paid operation.
 * Never exports a token or resolves ambient Vercel/CLI credentials. */
export async function withVcrLogin(options, operation, dependencies = {}) {
  const env = options.env ?? process.env;
  assert(
    env.GITHUB_REPOSITORY === REPOSITORY &&
      env.GITHUB_REPOSITORY_ID === "1403508327" &&
      env.GITHUB_REF === "refs/heads/main" &&
      env.GITHUB_WORKFLOW_REF ===
        `${REPOSITORY}/.github/workflows/release.yml@refs/heads/main` &&
      ["push", "workflow_dispatch"].includes(env.GITHUB_EVENT_NAME),
    "VCR_CONTEXT_DENIED",
  );
  assert(
    options.teamId === TEAM &&
      typeof options.policyId === "string" &&
      options.policyId === VCR_POLICY_ID,
    "VCR_POLICY_REQUIRED",
  );
  assert(typeof operation === "function", "VCR_OPERATION_REQUIRED");
  let requestUrl;
  try {
    requestUrl = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  } catch {
    throw Error("VCR_GITHUB_OIDC_DESTINATION_DENIED");
  }
  assert(
    requestUrl.protocol === "https:" &&
      (requestUrl.hostname === "actions.githubusercontent.com" ||
        requestUrl.hostname.endsWith(".actions.githubusercontent.com")) &&
      !requestUrl.port &&
      !requestUrl.username &&
      !requestUrl.password &&
      !requestUrl.hash,
    "VCR_GITHUB_OIDC_DESTINATION_DENIED",
  );
  assert(
    typeof env.ACTIONS_ID_TOKEN_REQUEST_TOKEN === "string" &&
      env.ACTIONS_ID_TOKEN_REQUEST_TOKEN.length > 0,
    "VCR_GITHUB_OIDC_CREDENTIAL_REQUIRED",
  );
  requestUrl.searchParams.set("audience", VCR_AUDIENCE);
  const request = dependencies.fetch ?? requestHttps;
  const runDocker = dependencies.docker ?? docker;
  const directory = await mkdtemp(path.join(tmpdir(), "feedcode-vcr-"));
  let token;
  let failure;
  let result;
  let cleanupFailed = false;
  let diagnosticStage = "OIDC_REQUEST";
  let diagnosticHttpStatus;
  let diagnosticOAuthErrorCode;
  let diagnosticOAuthDescriptionHints;
  let diagnosticGithubClaims;
  const observedRequest = async (...args) => { const response = await request(...args); diagnosticHttpStatus = Number.isInteger(response.status) ? response.status : undefined; return response; };
  try {
    await chmod(directory, 0o700);
    const oidc = await boundedJson(
      await observedRequest(requestUrl.href, {
        headers: {
          Authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`,
        },
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      }),
    );
    assert(
      typeof oidc.value === "string" && oidc.value.length > 0,
      "VCR_GITHUB_OIDC_INVALID",
    );
    diagnosticGithubClaims = githubClaimChecks(oidc.value);
    diagnosticStage = "TOKEN_EXCHANGE"; diagnosticHttpStatus = undefined;
    const response = await boundedJson(
      await observedRequest(API, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
          client_id: CLIENT,
          subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
          requested_token_type: "urn:ietf:params:oauth:token-type:access_token",
          team_id_or_slug: TEAM,
          subject_token: oidc.value,
          policy_id: options.policyId,
        }),
      }),
      (code, hints) => { diagnosticOAuthErrorCode = code; diagnosticOAuthDescriptionHints = hints; },
    );
    diagnosticStage = "TOKEN_VALIDATION";
    if (
      typeof response.access_token === "string" &&
      response.access_token.length > 0
    )
      token = response.access_token;
    assert(
      token &&
        Number.isInteger(response.expires_in) &&
        response.expires_in >= 60 &&
        response.expires_in <= 3600 &&
        response.token_type?.toLowerCase() === "bearer",
      "VCR_SHORT_LIVED_TOKEN_REQUIRED",
    );
    const expiresAt = Date.now() + response.expires_in * 1000 - 30000;
    diagnosticStage = "DOCKER_LOGIN"; diagnosticHttpStatus = undefined;
    await runDocker(
      ["login", "--username", TEAM, "--password-stdin", REGISTRY],
      token,
      directory,
    );
    assert(Date.now() < expiresAt, "VCR_TOKEN_EXPIRED_BEFORE_OPERATION");
    diagnosticStage = "MANIFEST_OPERATION"; diagnosticHttpStatus = undefined;
    result = await operation(
      Object.freeze({ dockerConfig: directory, registry: REGISTRY, expiresAt }),
    );
  } catch {
    failure = Object.assign(Error("VCR_AUTH_OR_OPERATION_FAILED"), { diagnosticStage, ...(diagnosticOAuthDescriptionHints === undefined ? {} : { diagnosticOAuthDescriptionHints }), ...(diagnosticOAuthErrorCode === undefined ? {} : { diagnosticOAuthErrorCode }), ...(diagnosticGithubClaims === undefined ? {} : { diagnosticGithubClaims }), ...(diagnosticHttpStatus === undefined ? {} : { diagnosticHttpStatus }) });
  } finally {
    if (token) {
      try {
        await runDocker(["logout", REGISTRY], undefined, directory);
      } catch {
        cleanupFailed = true;
      }
      try {
        const response = await request(`${API}/revoke`, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(15000),
          body: new URLSearchParams({
            client_id: CLIENT,
            token,
            token_type_hint: "access_token",
          }),
        });
        if (!response.ok) cleanupFailed = true;
        response.body?.destroy?.();
      } catch {
        cleanupFailed = true;
      }
    }
    try {
      await rm(directory, { recursive: true, force: true });
    } catch {
      cleanupFailed = true;
    }
  }
  assert(!cleanupFailed, "VCR_CREDENTIAL_CLEANUP_FAILED");
  if (failure) throw failure;
  return result;
}
