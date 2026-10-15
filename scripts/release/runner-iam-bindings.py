#!/usr/bin/env python3
"""Apply only the approved runner bindings, preserving existing IAM policies."""
import argparse
import copy
import hashlib
import importlib.util
import json
import pathlib
import subprocess
import urllib.error
import urllib.request

spec = importlib.util.spec_from_file_location('runner_iam', pathlib.Path(__file__).with_name('runner-iam.py'))
iam = importlib.util.module_from_spec(spec)
spec.loader.exec_module(iam)
RUNTIME = 'serviceAccount:release-runner-runtime@satsuniccode.iam.gserviceaccount.com'
QUALIFIER = 'serviceAccount:release-runner-qualifier@satsuniccode.iam.gserviceaccount.com'
WIF = 'principalSet://iam.googleapis.com/projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/attribute.repository_id/1403508327'
TARGETS = (
    ('cloudresourcemanager.googleapis.com', 'projects/satsuniccode', 'POST', {
        'projects/satsuniccode/roles/releaseRunnerExecution': [RUNTIME, QUALIFIER],
        'projects/satsuniccode/roles/releaseRunnerEventReceiver': [RUNTIME]}),
    ('secretmanager.googleapis.com', 'projects/295420145391/secrets/feedcode-vercel-sandbox-runtime', 'GET', {
        'projects/satsuniccode/roles/releaseRunnerCredentialReader': [RUNTIME, QUALIFIER]}),
    ('iam.googleapis.com', 'projects/satsuniccode/serviceAccounts/release-runner-runtime@satsuniccode.iam.gserviceaccount.com', 'POST', {
        'roles/iam.serviceAccountUser': ['serviceAccount:release-deployer@satsuniccode.iam.gserviceaccount.com']}),
    ('iam.googleapis.com', 'projects/satsuniccode/serviceAccounts/release-runner-qualifier@satsuniccode.iam.gserviceaccount.com', 'POST', {
        'roles/iam.workloadIdentityUser': [WIF]}),
)


def normalized(policy):
    bindings = [{**binding, 'members': sorted(binding.get('members', []))} for binding in policy.get('bindings', [])]
    result = {key: value for key, value in policy.items() if key not in ('etag', 'version', 'bindings')}
    result['bindings'] = sorted(bindings, key=lambda value: json.dumps(value, sort_keys=True))
    return result


def merge(policy, grants):
    if not policy.get('etag'):
        raise ValueError('IAM_ETAG_REQUIRED')
    result = copy.deepcopy(policy)
    for role, members in grants.items():
        matches = [binding for binding in result.get('bindings', []) if binding.get('role') == role and not binding.get('condition')]
        if len(matches) > 1:
            raise ValueError('AMBIGUOUS_IAM_BINDING')
        if matches:
            matches[0]['members'] = sorted(set(matches[0].get('members', [])) | set(members))
        else:
            result.setdefault('bindings', []).append({'role': role, 'members': sorted(members)})
    return result


def transport():
    try:
        result = subprocess.run(['gcloud', 'auth', 'application-default', 'print-access-token'], capture_output=True, text=True, timeout=30)
    except subprocess.TimeoutExpired:
        raise ValueError('ADC_TIMEOUT_NO_MUTATION') from None
    if result.returncode or not result.stdout.strip():
        raise ValueError('ADC_UNAVAILABLE')
    token = result.stdout.strip()
    opener = urllib.request.build_opener(iam.ingest.NoRedirect)
    def request(host, path, method='GET', body=None):
        if host not in ('cloudresourcemanager.googleapis.com', 'secretmanager.googleapis.com', 'iam.googleapis.com'):
            raise ValueError('UNAPPROVED_HOST')
        req = urllib.request.Request('https://' + host + '/v1/' + path, method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json', 'X-Goog-User-Project': 'satsuniccode'})
        try:
            with opener.open(req, timeout=30) as response:
                raw = response.read(1048577)
                if len(raw) > 1048576:
                    raise ValueError('RESPONSE_BOUND_EXCEEDED')
                return response.status, json.loads(raw)
        except urllib.error.HTTPError as error:
            return error.code, {}
    return request


def get_policy(request, host, resource, method):
    path = resource + ':getIamPolicy'
    if method == 'GET' or host == 'iam.googleapis.com':
        path += '?options.requestedPolicyVersion=3'
    code, policy = request(host, path, method, {'options': {'requestedPolicyVersion': 3}} if host == 'cloudresourcemanager.googleapis.com' else None)
    if code != 200 or not policy.get('etag'):
        raise ValueError('IAM_POLICY_NOT_VERIFIED')
    return policy


def apply(request, directory, expected_wif):
    provider = 'projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/providers/github'
    code, live = request('iam.googleapis.com', provider)
    if code != 200 or live.get('disabled', False) is not False or any(live.get(key) != expected_wif.get(key) for key in ('name', 'state', 'oidc', 'attributeMapping', 'attributeCondition')):
        raise ValueError('WIF_DRIFT_NO_MUTATION')
    for name, permissions in iam.ROLES.items():
        code, role = request('iam.googleapis.com', 'projects/satsuniccode/roles/' + name)
        if code != 200 or not iam.matches(role, {'name': 'projects/satsuniccode/roles/' + name, 'stage': 'GA', 'includedPermissions': permissions}):
            raise ValueError('ROLE_DRIFT_NO_MUTATION')
    for name in iam.ACCOUNTS:
        email = name + '@satsuniccode.iam.gserviceaccount.com'
        code, account = request('iam.googleapis.com', 'projects/satsuniccode/serviceAccounts/' + email)
        if code != 200 or not iam.matches(account, {'email': email}):
            raise ValueError('ACCOUNT_DRIFT_NO_MUTATION')
    code, secret = request('secretmanager.googleapis.com', TARGETS[1][1])
    if code != 200 or secret.get('name') != TARGETS[1][1]:
        raise ValueError('SECRET_DRIFT_NO_MUTATION')
    prepared = []
    for index, (host, resource, method, grants) in enumerate(TARGETS):
        policy = get_policy(request, host, resource, method)
        expected = merge(policy, grants)
        intent = pathlib.Path(directory) / ('binding-' + str(index) + '.intent.json')
        if intent.exists():
            previous = iam.private_journal(intent)
            if previous.get('resource') != resource or previous.get('expectedHash') != hashlib.sha256(json.dumps(normalized(policy), sort_keys=True).encode()).hexdigest():
                raise ValueError('IAM_OUTCOME_UNKNOWN_RECONCILE_NO_RETRY')
        prepared.append((host, resource, method, policy, expected, intent))
    for host, resource, method, policy, expected, intent in prepared:
        if normalized(policy) == normalized(expected):
            continue
        iam.ingest.write_receipt(intent, {'resource': resource, 'status': 'INTENT_RECONCILE_BEFORE_RETRY', 'expectedHash': hashlib.sha256(json.dumps(normalized(expected), sort_keys=True).encode()).hexdigest()})
        code, _ = request(host, resource + ':setIamPolicy', 'POST', {'policy': expected})
        if code != 200:
            raise ValueError('IAM_OUTCOME_UNKNOWN_RECONCILE_NO_RETRY')
        readback = get_policy(request, host, resource, method)
        if normalized(readback) != normalized(expected) or (policy.get('version') == 3 and readback.get('version') != 3):
            raise ValueError('IAM_READBACK_MISMATCH_RECONCILE_NO_RETRY')
        iam.ingest.write_receipt(str(intent) + '.verified.json', {'resource': resource, 'status': 'EXACT_BINDINGS_READBACK_VERIFIED', 'policyHash': hashlib.sha256(json.dumps(normalized(readback), sort_keys=True).encode()).hexdigest()})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--execute', action='store_true')
    parser.add_argument('--approval')
    parser.add_argument('--approval-sha256')
    parser.add_argument('--journal-directory')
    args = parser.parse_args()
    if not args.execute:
        print(json.dumps({'status': 'NOT_RUN', 'credentialReads': 0, 'mutations': 0}))
        return
    if not all((args.approval, args.approval_sha256, args.journal_directory)):
        raise ValueError('EXPLICIT_INPUTS_REQUIRED')
    raw = pathlib.Path(args.approval).read_bytes()
    approval = json.loads(raw)
    if hashlib.sha256(raw).hexdigest() != args.approval_sha256 or approval.get('status') != 'APPROVED_WITH_DURATION_OVERRIDE' or approval.get('customRoles') != iam.ROLES or approval.get('principals') != [name + '@satsuniccode.iam.gserviceaccount.com' for name in iam.ACCOUNTS] or approval.get('wifPrincipalSet') != WIF or not approval.get('directHumanEvidenceVerified'):
        raise ValueError('EXACT_APPROVAL_REQUIRED')
    root = pathlib.Path(__file__).resolve().parents[2]
    expected = json.loads((root / 'docs/evidence/first-production-release/provider-setup.json').read_text())['resources']['wif_provider']['metadata']
    if hashlib.sha256(json.dumps(expected, sort_keys=True, separators=(',', ':')).encode()).hexdigest() != '63f08a2ed004c125457ad7ca3f4a18c5d82ae7eb5023dce7f7cc039d765e2570':
        raise ValueError('WIF_EXPECTATION_DRIFT_NO_MUTATION')
    receipt = json.loads((root / 'docs/evidence/first-production-release/production-secret-seed-readback.json').read_text())
    if receipt.get('status') != 'SEEDED_EXACT_VERSION_READBACK' or receipt.get('resource') != TARGETS[1][1] + '/versions/1':
        raise ValueError('SECRET_SEED_NOT_VERIFIED')
    fd = iam.ingest.private_directory(args.journal_directory)
    iam.os.close(fd)
    apply(transport(), args.journal_directory, expected)
    print(json.dumps({'status': 'APPROVED_BINDINGS_VERIFIED', 'policyTargets': 4, 'cloudRunInvoker': 'DEFERRED_UNTIL_EXACT_DEPLOYED_SERVICE_METADATA'}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        safe = str(error) if isinstance(error, ValueError) and str(error).replace('_', '').isupper() else 'OPERATION_UNKNOWN_RECONCILE_NO_RETRY'
        print(json.dumps({'status': safe}))
        raise SystemExit(1)
