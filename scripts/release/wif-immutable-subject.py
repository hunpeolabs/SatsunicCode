#!/usr/bin/env python3
"""One approved WIF condition update; no IAM binding writes or retry."""
import argparse
import copy
import hashlib
import importlib.util
import json
import os
import pathlib
import re
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs/evidence/first-production-release'
PROVIDER = 'projects/295420145391/locations/global/workloadIdentityPools/satsuniccode-production/providers/github'
OLD_SUBJECT = 'repo:phamhungptithcm/SatsunicCode:environment:production'
NEW_SUBJECT = 'repo:phamhungptithcm@32831453/SatsunicCode@1403508327:environment:production'
PLAN_HASH = '0c0684fa70774fa307fcd474f0fa18e3d872b458a050f945a16740f75ec90c08'
PACKET_HASH = '110ca5629b605547fa6a2e0476541352614e5c3df5662e4b727d806d42aa66c3'


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def load_approved():
    approval = json.loads((EVIDENCE / 'wif-immutable-subject-human-approval.json').read_text())
    for field, expected in [('plan', PLAN_HASH), ('packet', PACKET_HASH)]:
        path = ROOT / approval[field]
        if approval[field + 'Sha256'] != expected or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError('APPROVAL_INPUT_DRIFT')
    if approval.get('status') != 'HUMAN_APPROVED' or approval.get('questionCallId') != 'call_53ffc9fe74414514832d4fc8954f4439' or approval.get('answer') != 'Duyệt sửa và xác minh đúng phạm vi này':
        raise ValueError('EXACT_HUMAN_APPROVAL_REQUIRED')
    packet = json.loads((ROOT / approval['packet']).read_text())
    old = json.loads((EVIDENCE / 'provider-setup.json').read_text())['resources']['wif_provider']['metadata']
    if digest(old) != '63f08a2ed004c125457ad7ca3f4a18c5d82ae7eb5023dce7f7cc039d765e2570':
        raise ValueError('HISTORICAL_BASELINE_DRIFT')
    if packet['provider'] != PROVIDER or packet['updateMask'] != ['attributeCondition'] or packet['before'] != {'attributeCondition': old['attributeCondition']} or packet['after'] != {'attributeCondition': old['attributeCondition'].replace(OLD_SUBJECT, NEW_SUBJECT)}:
        raise ValueError('EXACT_SINGLE_FIELD_DELTA_REQUIRED')
    return old, packet['after']['attributeCondition']


def receipt(path, value):
    # Exclusive creation makes uncertain mutations non-repeatable, including after crashes.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'w') as stream:
        stream.write(json.dumps(value, indent=2) + '\n')
        stream.flush()
        os.fsync(stream.fileno())
    directory = os.open(path.parent, os.O_RDONLY)
    try:
        os.fsync(directory)
    finally:
        os.close(directory)


def apply(request, bindings, journal, old, condition, sleep=time.sleep):
    if (journal / 'mutation.intent.json').exists():
        raise ValueError('EXISTING_INTENT_RECONCILE_NO_RETRY')
    code, before = request('iam.googleapis.com', PROVIDER)
    if code != 200 or before.get('disabled', False) is not False or any(before.get(k) != old.get(k) for k in ('name', 'state', 'oidc', 'attributeMapping', 'attributeCondition')):
        raise ValueError('PRESTATE_DRIFT_NO_MUTATION')
    baseline = bindings()
    receipt(journal / 'before.json', {'provider': before, 'policies': baseline})
    # Final fresh prestate after policy reads, immediately before durable intent/PATCH.
    code, fresh = request('iam.googleapis.com', PROVIDER)
    if code != 200 or fresh != before or bindings() != baseline:
        raise ValueError('FRESH_PRESTATE_DRIFT_NO_MUTATION')
    body = {'name': PROVIDER, 'attributeCondition': condition}
    receipt(journal / 'mutation.intent.json', {'provider': PROVIDER, 'updateMask': ['attributeCondition'], 'body': body, 'beforeHash': digest(before), 'iamHash': digest(baseline), 'status': 'RECONCILE_BEFORE_ANY_RETRY'})
    code, operation = request('iam.googleapis.com', PROVIDER + '?updateMask=attributeCondition', 'PATCH', body)
    if code != 200:
        raise ValueError('PATCH_UNKNOWN_RECONCILE_NO_RETRY')
    name = operation.get('name', '')
    if not re.fullmatch(re.escape(PROVIDER) + r'/operations/[A-Za-z0-9_-]+', name):
        raise ValueError('OPERATION_NAME_UNVERIFIED_NO_RETRY')
    receipt(journal / 'operation.json', {'name': name})
    for attempt in range(6):
        if operation.get('done') is True:
            break
        if attempt:
            sleep(2)
        code, operation = request('iam.googleapis.com', name)
        if code != 200:
            raise ValueError('OPERATION_UNKNOWN_RECONCILE_NO_RETRY')
    if operation.get('done') is not True or 'error' in operation:
        raise ValueError('OPERATION_NOT_SUCCESSFUL_RECONCILE_NO_RETRY')
    code, after = request('iam.googleapis.com', PROVIDER)
    expected = copy.deepcopy(before)
    expected['attributeCondition'] = condition
    after_policies = bindings()
    if code != 200 or after != expected or after_policies != baseline:
        raise ValueError('POSTSTATE_DRIFT_RECONCILE_NO_RETRY')
    result = {'status': 'EXACT_CONDITION_UPDATE_READBACK_VERIFIED', 'provider': after, 'policiesBeforeSha256': digest(baseline), 'policiesAfterSha256': digest(after_policies), 'bindingsUnchanged': True, 'mutations': 1, 'vmCalls': 0, 'deployments': 0, 'authenticationExecution': 'NOT_RUN', 'productionReadiness': 'BLOCKED'}
    receipt(journal / 'verified.json', result)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--execute', action='store_true')
    args = parser.parse_args()
    old, condition = load_approved()
    if not args.execute:
        print(json.dumps({'status': 'APPROVED_INPUTS_VERIFIED_NOT_RUN', 'mutations': 0, 'credentialReads': 0}))
        return
    journal = pathlib.Path('/private/tmp/feedcode-wif-immutable-subject-v1')
    journal.mkdir(mode=0o700, exist_ok=True)
    if journal.is_symlink() or journal.stat().st_mode & 0o077 or journal.stat().st_uid != os.getuid():
        raise ValueError('PRIVATE_JOURNAL_REQUIRED')
    spec = importlib.util.spec_from_file_location('bindings', ROOT / 'scripts/release/runner-iam-bindings.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    request = module.transport()
    def policies():
        targets = [(h, r, m) for h, r, m, _ in module.TARGETS]
        targets.append(('iam.googleapis.com', 'projects/satsuniccode/serviceAccounts/release-deployer@satsuniccode.iam.gserviceaccount.com', 'POST'))
        return {resource: module.get_policy(request, host, resource, method) for host, resource, method in targets}
    result = apply(request, policies, journal, old, condition)
    print(json.dumps({'status': result['status'], 'bindingsUnchanged': True, 'mutations': 1, 'vmCalls': 0, 'deployments': 0}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        safe = str(error) if isinstance(error, ValueError) and re.fullmatch('[A-Z_]+', str(error)) else 'OPERATION_UNKNOWN_RECONCILE_NO_RETRY'
        print(json.dumps({'status': safe}))
        raise SystemExit(1)
