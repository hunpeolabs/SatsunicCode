import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import {
  withVcrLogin,
  VCR_AUDIENCE,
  VCR_POLICY_ID,
} from "../../scripts/release/vcr-oidc.mjs";

const env = {
  GITHUB_REPOSITORY: "phamhungptithcm/SatsunicCode",
  GITHUB_REPOSITORY_ID: "1403508327",
  GITHUB_REF: "refs/heads/main",
  GITHUB_WORKFLOW_REF:
    "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main",
  GITHUB_EVENT_NAME: "workflow_dispatch",
  ACTIONS_ID_TOKEN_REQUEST_URL:
    "https://vstoken.actions.githubusercontent.com/token",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "github-test-credential",
};
const options = {
  env,
  teamId: "team_dtLGNjdUdVHnPLE22vOJlugW",
  policyId: VCR_POLICY_ID,
};
function fixture(overrides = {}) {
  const calls = [];
  const directories = [];
  return {
    calls,
    directories,
    dependencies: {
      fetch: async (url, init) => {
        calls.push({ url, init });
        if (String(url).endsWith("/revoke"))
          return new Response("", { status: overrides.revokeStatus ?? 200 });
        const value = String(url).includes("actions.githubusercontent.com")
          ? { value: "github-test-jwt" }
          : {
              access_token: "vercel-test-credential",
              token_type: "Bearer",
              expires_in: 300,
              ...overrides.token,
            };
        return new Response(
          overrides.large ? "x".repeat(17000) : JSON.stringify(value),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        );
      },
      docker: async (args, input, dir) => {
        directories.push(dir);
        calls.push({ args, input });
        if (overrides.loginFailure && args[0] === "login")
          throw Error("SECRET-MUST-NOT-ESCAPE");
        if (overrides.logoutFailure && args[0] === "logout")
          throw Error("SECRET-MUST-NOT-ESCAPE");
      },
    },
  };
}
test("exact context exchanges, stdin login, operation, logout and revoke; config removed", async () => {
  const f = fixture();
  let dir;
  const result = await withVcrLogin(
    options,
    async (context) => {
      dir = context.dockerConfig;
      assert.equal(context.registry, "vcr.vercel.com");
      assert.equal(Object.hasOwn(context, "token"), false);
      assert(context.expiresAt > Date.now());
      return "done";
    },
    f.dependencies,
  );
  assert.equal(result, "done");
  assert.equal(f.calls.length, 5);
  assert.equal(
    new URL(f.calls[0].url).searchParams.get("audience"),
    VCR_AUDIENCE,
  );
  assert.deepEqual(f.calls[2].args, [
    "login",
    "--username",
    options.teamId,
    "--password-stdin",
    "vcr.vercel.com",
  ]);
  assert.equal(f.calls[1].init.body.get("policy_id"), options.policyId);
  assert.equal(f.calls[1].init.redirect, "error");
  assert.equal(
    f.calls[4].url,
    "https://api.vercel.com/login/oauth/token/revoke",
  );
  await assert.rejects(access(dir));
});
test("denies an unreviewed policy before any credential request", async () => {
  const f = fixture();
  await assert.rejects(
    withVcrLogin(
      { ...options, policyId: "pol-other" },
      () => {},
      f.dependencies,
    ),
    /VCR_POLICY_REQUIRED/,
  );
  assert.equal(f.calls.length, 0);
});
for (const [key, value] of Object.entries({
  GITHUB_REF: "refs/heads/evil",
  GITHUB_REPOSITORY_ID: "1",
  GITHUB_REPOSITORY: "evil/fork",
  GITHUB_EVENT_NAME: "pull_request",
  GITHUB_WORKFLOW_REF: "evil/workflow",
})) {
  test(`denies changed ${key} before credential request`, async () => {
    const f = fixture();
    await assert.rejects(
      withVcrLogin(
        { ...options, env: { ...env, [key]: value } },
        () => {},
        f.dependencies,
      ),
      /VCR_CONTEXT_DENIED/,
    );
    assert.equal(f.calls.length, 0);
  });
}
for (const url of [
  "http://vstoken.actions.githubusercontent.com/token",
  "https://evil.com/token",
  "https://user@vstoken.actions.githubusercontent.com/token",
  "not-a-url",
]) {
  test(`denies unsafe OIDC URL ${url}`, async () => {
    const f = fixture();
    await assert.rejects(
      withVcrLogin(
        { ...options, env: { ...env, ACTIONS_ID_TOKEN_REQUEST_URL: url } },
        () => {},
        f.dependencies,
      ),
      /VCR_GITHUB_OIDC_DESTINATION_DENIED/,
    );
    assert.equal(f.calls.length, 0);
  });
}
test("long lived token rejected and still revoked", async () => {
  const f = fixture({ token: { expires_in: 3601 } });
  await assert.rejects(
    withVcrLogin(
      options,
      () => assert.fail("operation forbidden"),
      f.dependencies,
    ),
    /^Error: VCR_AUTH_OR_OPERATION_FAILED$/,
  );
  assert(f.calls.some((x) => String(x.url).endsWith("/revoke")));
  assert(!f.calls.some((x) => x.args?.[0] === "login"));
  await assert.rejects(access(f.directories[0]));
});
test("operation error sanitized while credentials cleaned", async () => {
  const f = fixture();
  await assert.rejects(
    withVcrLogin(
      options,
      () => {
        throw Error("PRIVATE-OPERATOR-DATA");
      },
      f.dependencies,
    ),
    /^Error: VCR_AUTH_OR_OPERATION_FAILED$/,
  );
  assert.equal(
    f.calls.at(-1).url,
    "https://api.vercel.com/login/oauth/token/revoke",
  );
  await assert.rejects(access(f.directories[0]));
});
for (const failure of [
  { loginFailure: true },
  { logoutFailure: true },
  { revokeStatus: 500 },
]) {
  test(`cleans config and attempts revocation on ${Object.keys(failure)[0]}`, async () => {
    const f = fixture(failure);
    await assert.rejects(
      withVcrLogin(options, () => {}, f.dependencies),
      /VCR_AUTH_OR_OPERATION_FAILED|VCR_CREDENTIAL_CLEANUP_FAILED/,
    );
    assert(f.calls.some((x) => String(x.url).endsWith("/revoke")));
    await assert.rejects(access(f.directories[0]));
  });
}
test("oversized response denied without any container login or operation", async () => {
  const f = fixture({ large: true });
  await assert.rejects(
    withVcrLogin(
      options,
      () => assert.fail("operation forbidden"),
      f.dependencies,
    ),
    /VCR_AUTH_OR_OPERATION_FAILED/,
  );
  assert(!f.calls.some((x) => x.args));
});

test("fixed diagnostics distinguish token exchange HTTP failure without body", async () => {
 const f=fixture(); const original=f.dependencies.fetch;
 f.dependencies.fetch=async(url,init)=>String(url).endsWith('/token')?new Response('SECRET-MUST-NOT-ESCAPE',{status:403,headers:{'content-type':'application/json'}}):original(url,init);
 await assert.rejects(withVcrLogin(options,async()=>{},f.dependencies),error=>{assert.equal(error.diagnosticStage,'TOKEN_EXCHANGE');assert.equal(error.diagnosticHttpStatus,403);assert.ok(!JSON.stringify(error).includes('SECRET'));return true;});
});
test("docker failure diagnostic does not reuse prior successful HTTP status", async () => {
 const f=fixture({loginFailure:true});
 await assert.rejects(withVcrLogin(options,async()=>{},f.dependencies),error=>{assert.equal(error.diagnosticStage,'DOCKER_LOGIN');assert.equal(error.diagnosticHttpStatus,undefined);return true;});
 assert.ok(f.calls.some(x=>x.url?.endsWith('/revoke')));
});

test("token exchange transport failure does not reuse OIDC HTTP200", async () => {
 const f=fixture();const original=f.dependencies.fetch;f.dependencies.fetch=async(url,init)=>{if(String(url).endsWith('/token'))throw Error('SECRET');return original(url,init);};
 await assert.rejects(withVcrLogin(options,async()=>{},f.dependencies),error=>{assert.equal(error.diagnosticStage,'TOKEN_EXCHANGE');assert.equal(error.diagnosticHttpStatus,undefined);return true;});
});

for(const [providerCode,expected] of [['invalid_grant','invalid_grant'],['PRIVATE-ARBITRARY-CODE','UNKNOWN']]) test(`OAuth diagnostic allowlist ${expected}`, async()=>{
 const f=fixture(),original=f.dependencies.fetch;f.dependencies.fetch=async(url,init)=>String(url).endsWith('/token')?new Response(JSON.stringify({error:providerCode,error_description:'SECRET-DESCRIPTION'}),{status:400,headers:{'content-type':'application/json'}}):original(url,init);
 await assert.rejects(withVcrLogin(options,async()=>{},f.dependencies),error=>{assert.equal(error.diagnosticOAuthErrorCode,expected);assert.ok(!JSON.stringify(error).includes('SECRET'));assert.ok(!JSON.stringify(error).includes('PRIVATE'));return true;});
});
test('claim diagnostics expose only fixed booleans and never validate authorization', async()=>{
 const {githubClaimChecks}=await import('../../scripts/release/vcr-oidc.mjs');const claims={iss:'https://token.actions.githubusercontent.com',aud:VCR_AUDIENCE,repository:'phamhungptithcm/SatsunicCode',repository_owner:'phamhungptithcm',ref:'refs/heads/main',workflow_ref:env.GITHUB_WORKFLOW_REF,sub:'repo:phamhungptithcm/SatsunicCode:environment:production',private:'SECRET'};
 const token='header.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.signature';const result=githubClaimChecks(token);assert.equal(Object.keys(result).length,9);assert.equal(result.productionSubject,true);assert.equal(result.immutableProductionSubject,false);assert.equal(result.productionEnvironment,false);assert.ok(Object.values(result).every(x=>typeof x==='boolean'));assert.ok(!JSON.stringify(result).includes('SECRET'));assert.equal(githubClaimChecks('bad'),undefined);assert.equal(githubClaimChecks('x'.repeat(16385)),undefined);assert.equal(githubClaimChecks('x.'+Buffer.from('[]').toString('base64url')+'.x'),undefined);
});

test('immutable production subject and environment are compared without exposing claims', async()=>{
 const {githubClaimChecks}=await import('../../scripts/release/vcr-oidc.mjs');const token='x.'+Buffer.from(JSON.stringify({sub:'repo:phamhungptithcm@32831453/SatsunicCode@1403508327:environment:production',environment:'production',private:'SECRET'})).toString('base64url')+'.x';const result=githubClaimChecks(token);assert.equal(result.immutableProductionSubject,true);assert.equal(result.productionEnvironment,true);assert.equal(result.productionSubject,false);assert.ok(!JSON.stringify(result).includes('SECRET'));
});
test('description classification emits only literal keyword hints', async()=>{
 const {oauthDescriptionHints}=await import('../../scripts/release/vcr-oidc.mjs');assert.deepEqual(oauthDescriptionHints('Policy not found; subject TOKEN SECRET'),['POLICY','SUBJECT','TOKEN']);assert.deepEqual(oauthDescriptionHints('arbitrary SECRET'),[]);assert.deepEqual(oauthDescriptionHints('policy'+ 'x'.repeat(4096)),[]);assert.deepEqual(oauthDescriptionHints({policy:'SECRET'}),[]);
});
