#!/usr/bin/env python3
"""Create only the approved new runner identities and custom roles; no grants."""
import argparse
import hashlib
import importlib.util
import json
import pathlib
import os
import stat
import subprocess
import urllib.error
import urllib.request

spec = importlib.util.spec_from_file_location('ingest', pathlib.Path(__file__).with_name('credential-ingest.py'))
ingest = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ingest)
ACCOUNTS = ('release-runner-runtime', 'release-runner-qualifier')
ROLES = {
    'releaseRunnerExecution': ['datastore.databases.get', 'datastore.databases.getMetadata', 'datastore.entities.get', 'datastore.entities.list', 'datastore.entities.create', 'datastore.entities.update'],
    'releaseRunnerCredentialReader': ['secretmanager.secrets.get', 'secretmanager.versions.get', 'secretmanager.versions.access'],
    'releaseRunnerEventReceiver': ['eventarc.events.receiveEvent'],
}


def matches(readback, expected):
    return all(sorted(readback.get(key, [])) == sorted(value) if key == 'includedPermissions' else readback.get(key) == value for key, value in expected.items()) and not readback.get('deleted', False) and not readback.get('disabled', False)


def private_journal(path):
    directory = ingest.private_directory(path.parent)
    try:
        fd = os.open(path.name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=directory)
        try:
            info = os.fstat(fd)
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600 or not 1 <= info.st_size <= 8192:
                raise ValueError('PRIVATE_JOURNAL_REQUIRED')
            raw = os.read(fd, 8193)
            if len(raw) > 8192:
                raise ValueError('PRIVATE_JOURNAL_REQUIRED')
            return json.loads(raw)
        finally:
            os.close(fd)
    finally:
        os.close(directory)


def transport():
    try:
        result = subprocess.run(['gcloud', 'auth', 'application-default', 'print-access-token'], capture_output=True, text=True, timeout=30)
    except subprocess.TimeoutExpired:
        raise ValueError('ADC_TIMEOUT_NO_MUTATION') from None
    if result.returncode or not result.stdout.strip():
        raise ValueError('ADC_UNAVAILABLE')
    token = result.stdout.strip()
    opener = urllib.request.build_opener(ingest.NoRedirect)
    def request(path, method='GET', body=None):
        req = urllib.request.Request('https://iam.googleapis.com/v1/' + path, method=method,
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


def create_resources(request, directory, expected_wif):
    provider = 'projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/providers/github'
    code, live = request(provider)
    if code != 200 or live.get('disabled', False) is not False or any(live.get(key) != expected_wif.get(key) for key in ('name', 'state', 'oidc', 'attributeMapping', 'attributeCondition')):
        raise ValueError('WIF_DRIFT_NO_MUTATION')
    needed = {permission for values in ROLES.values() for permission in values}
    cursor = None
    for _ in range(100):
        body = {'fullResourceName': '//cloudresourcemanager.googleapis.com/projects/satsuniccode', 'pageSize': 1000}
        if cursor:
            body['pageToken'] = cursor
        code, page = request('permissions:queryTestablePermissions', 'POST', body)
        if code != 200:
            raise ValueError('PERMISSION_SUPPORT_NOT_VERIFIED')
        for permission in page.get('permissions', []):
            if permission.get('customRolesSupportLevel', 'SUPPORTED') == 'SUPPORTED' and permission.get('stage') != 'DISABLED':
                needed.discard(permission.get('name'))
        cursor = page.get('nextPageToken')
        if not needed or not cursor:
            break
    if needed:
        raise ValueError('PERMISSION_SUPPORT_NOT_VERIFIED')
    targets = []
    for name in ACCOUNTS:
        email = name + '@satsuniccode.iam.gserviceaccount.com'
        targets.append(('sa-' + name, 'projects/satsuniccode/serviceAccounts/' + email,
            'projects/satsuniccode/serviceAccounts', {'accountId': name, 'serviceAccount': {'displayName': name}}, {'email': email}))
    for name, permissions in ROLES.items():
        targets.append(('role-' + name, 'projects/satsuniccode/roles/' + name,
            'projects/satsuniccode/roles', {'roleId': name, 'role': {'title': name, 'stage': 'GA', 'includedPermissions': permissions}}, {'name': 'projects/satsuniccode/roles/' + name, 'stage': 'GA', 'includedPermissions': permissions}))
    # Validate every absence and ledger path before creating anything.
    fd = ingest.private_directory(directory)
    ingest.os.close(fd)
    complete = set()
    for label, resource, _, body, expected in targets:
        intent = pathlib.Path(directory) / (label + '.intent.json')
        code, live = request(resource)
        if intent.exists():
            journal = private_journal(intent)
            body_hash = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()
            if journal.get('resource') != resource or journal.get('bodySha256') != body_hash or code != 200 or not matches(live, expected):
                raise ValueError('EXISTING_INTENT_UNRESOLVED_NO_RETRY')
            verified = pathlib.Path(str(intent) + '.verified.json')
            if not verified.exists():
                ingest.write_receipt(verified, {'status': 'CREATED_READBACK_VERIFIED', 'resource': resource, 'permissionsGranted': 0, 'reconciled': True})
            complete.add(label)
        elif code != 404:
            raise ValueError('RESOURCE_NOT_EXPLICITLY_ABSENT')
    for label, resource, endpoint, body, expected in targets:
        if label in complete:
            continue
        intent = pathlib.Path(directory) / (label + '.intent.json')
        ingest.write_receipt(intent, {'status': 'INTENT_RECONCILE_BEFORE_RETRY', 'resource': resource, 'bodySha256': hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()})
        code, _ = request(endpoint, 'POST', body)
        if code != 200:
            raise ValueError('CREATE_UNKNOWN_RECONCILE_NO_RETRY')
        code, readback = request(resource)
        if code != 200 or not matches(readback, expected):
            raise ValueError('RESOURCE_READBACK_MISMATCH')
        ingest.write_receipt(str(intent) + '.verified.json', {'status': 'CREATED_READBACK_VERIFIED', 'resource': resource, 'permissionsGranted': 0})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--execute', action='store_true')
    parser.add_argument('--approval')
    parser.add_argument('--approval-sha256')
    parser.add_argument('--journal-directory')
    args = parser.parse_args()
    if not args.execute:
        print(json.dumps({'status': 'NOT_RUN', 'mutations': 0, 'credentialReads': 0}))
        return
    if not all((args.approval, args.approval_sha256, args.journal_directory)):
        raise ValueError('EXPLICIT_INPUTS_REQUIRED')
    raw = pathlib.Path(args.approval).read_bytes()
    approval = json.loads(raw)
    if hashlib.sha256(raw).hexdigest() != args.approval_sha256 or approval.get('status') != 'APPROVED_WITH_DURATION_OVERRIDE' or approval.get('customRoles') != ROLES or approval.get('principals') != [name + '@satsuniccode.iam.gserviceaccount.com' for name in ACCOUNTS] or not approval.get('directHumanEvidenceVerified'):
        raise ValueError('EXACT_APPROVAL_REQUIRED')
    expected = json.loads((pathlib.Path(__file__).resolve().parents[2] / 'docs/evidence/first-production-release/provider-setup.json').read_text())['resources']['wif_provider']['metadata']
    if hashlib.sha256(json.dumps(expected, sort_keys=True, separators=(',', ':')).encode()).hexdigest() != '63f08a2ed004c125457ad7ca3f4a18c5d82ae7eb5023dce7f7cc039d765e2570':
        raise ValueError('WIF_EXPECTATION_DRIFT_NO_MUTATION')
    create_resources(transport(), args.journal_directory, expected)
    print(json.dumps({'status': 'IDENTITIES_ROLES_CREATED_VERIFIED', 'permissionsGranted': 0}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        safe = str(error) if isinstance(error, ValueError) and str(error).replace('_', '').isupper() else 'OPERATION_UNKNOWN_RECONCILE_NO_RETRY'
        print(json.dumps({'status': safe}))
        raise SystemExit(1)
