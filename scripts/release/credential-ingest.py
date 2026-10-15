#!/usr/bin/env python3
"""Seed only the approved new runner secret. Default execution is inert."""
import argparse
import base64
import hashlib
import json
import os
import pathlib
import stat
import subprocess
import urllib.error
import urllib.request

PROJECT = 'satsuniccode'
SECRET = 'feedcode-vercel-sandbox-runtime'
RESOURCE = f'projects/295420145391/secrets/{SECRET}'


def crc32c(data):
    value = 0xffffffff
    for byte in data:
        value ^= byte
        for _ in range(8):
            value = (value >> 1) ^ (0x82f63b78 if value & 1 else 0)
    return value ^ 0xffffffff


def private_read(path):
    path = pathlib.Path(path)
    directory = private_directory(path.parent)
    try:
        fd = os.open(path.name, os.O_RDONLY | os.O_NOFOLLOW, dir_fd=directory)
    finally:
        os.close(directory)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o600 or not 20 <= info.st_size <= 4096:
            raise ValueError('PRIVATE_TOKEN_FILE_REQUIRED')
        value = os.read(fd, 4097).strip()
        if not value or any(byte <= 32 or byte >= 127 for byte in value):
            raise ValueError('OPAQUE_TOKEN_INVALID')
        return value
    finally:
        os.close(fd)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def private_directory(path):
    fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    info = os.fstat(fd)
    if info.st_uid != os.getuid() or stat.S_IMODE(info.st_mode) != 0o700:
        os.close(fd)
        raise ValueError('PRIVATE_PARENT_REQUIRED')
    return fd


def client():
    try:
        result = subprocess.run(['gcloud', 'auth', 'application-default', 'print-access-token'], capture_output=True, text=True, timeout=30)
    except subprocess.TimeoutExpired:
        raise ValueError('ADC_TIMEOUT_NO_MUTATION') from None
    if result.returncode or not result.stdout.strip():
        raise ValueError('ADC_UNAVAILABLE')
    auth = result.stdout.strip()
    opener = urllib.request.build_opener(NoRedirect)
    def request(path, method='GET', body=None):
        req = urllib.request.Request('https://secretmanager.googleapis.com/v1/' + path,
            data=json.dumps(body).encode() if body is not None else None, method=method,
            headers={'Authorization': 'Bearer ' + auth, 'Content-Type': 'application/json', 'X-Goog-User-Project': PROJECT})
        try:
            with opener.open(req, timeout=30) as response:
                raw = response.read(65537)
                if len(raw) > 65536:
                    raise ValueError('RESPONSE_BOUND_EXCEEDED')
                return response.status, json.loads(raw)
        except urllib.error.HTTPError as error:
            # Never render provider bodies, request payloads or auth values.
            return error.code, {}
    return request


def write_receipt(path, data):
    path = pathlib.Path(path)
    directory = private_directory(path.parent)
    try:
        fd = os.open(path.name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=directory)
        with os.fdopen(fd, 'w') as file:
            json.dump(data, file, indent=2)
            file.flush()
            os.fsync(file.fileno())
        os.fsync(directory)
    finally:
        os.close(directory)


def seed(request, token, receipt):
    code, _ = request(RESOURCE)
    if code != 404:
        raise ValueError('SECRET_NOT_EXPLICITLY_ABSENT')
    # Durable intent precedes the first mutation. Any retry with this receipt stops.
    write_receipt(receipt, {'status': 'INTENT_RECONCILE_BEFORE_RETRY', 'resource': RESOURCE})
    code, secret = request(f'projects/295420145391/secrets?secretId={SECRET}', 'POST', {'replication': {'automatic': {}}})
    if code != 200 or secret.get('name') != RESOURCE:
        raise ValueError('CREATE_UNKNOWN_RECONCILE_NO_RETRY')
    code, version = request(RESOURCE + ':addVersion', 'POST', {'payload': {'data': base64.b64encode(token).decode(), 'dataCrc32c': str(crc32c(token))}})
    expected = RESOURCE + '/versions/1'
    if code != 200 or version.get('name') != expected:
        raise ValueError('VERSION_UNKNOWN_RECONCILE_NO_RETRY')
    code, readback = request(expected + ':access')
    payload = readback.get('payload', {})
    try:
        decoded = base64.b64decode(payload.get('data', ''), validate=True)
        checksum = int(payload.get('dataCrc32c', '-1'))
    except (ValueError, TypeError):
        raise ValueError('PAYLOAD_READBACK_INVALID') from None
    if code != 200 or readback.get('name') != expected or decoded != token or checksum != crc32c(token):
        raise ValueError('PAYLOAD_READBACK_MISMATCH')
    write_receipt(str(receipt) + '.verified.json', {'status': 'SEEDED_EXACT_VERSION_READBACK', 'resource': expected, 'tokenSha256': hashlib.sha256(token).hexdigest(), 'iamMutations': 0})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--execute', action='store_true')
    parser.add_argument('--token-file')
    parser.add_argument('--receipt')
    parser.add_argument('--approval')
    parser.add_argument('--approval-sha256')
    args = parser.parse_args()
    if not args.execute:
        print(json.dumps({'status': 'NOT_RUN', 'credentialReads': 0, 'mutations': 0}))
        return
    if not all((args.token_file, args.receipt, args.approval, args.approval_sha256)):
        raise ValueError('EXPLICIT_INPUTS_REQUIRED')
    raw = pathlib.Path(args.approval).read_bytes()
    approval = json.loads(raw)
    if hashlib.sha256(raw).hexdigest() != args.approval_sha256 or approval.get('status') != 'APPROVED_WITH_DURATION_OVERRIDE' or approval.get('approvedDurationDays') != 90 or approval.get('secret') != {'project': PROJECT, 'name': SECRET, 'initialVersion': '1', 'payload': 'NEW_TOKEN_ONLY_NEVER_LOGGED', 'absentPrecondition': True}:
        raise ValueError('EXACT_APPROVAL_REQUIRED')
    if pathlib.Path(args.receipt).exists():
        raise ValueError('EXISTING_INTENT_RECONCILE_NO_RETRY')
    token = private_read(args.token_file)
    seed(client(), token, args.receipt)
    print(json.dumps({'status': 'SEEDED_EXACT_VERSION_READBACK', 'resource': RESOURCE + '/versions/1'}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Exception repr/tracebacks can contain protected HTTP/request data.
        safe = str(error) if isinstance(error, ValueError) and str(error).replace('_', '').isupper() else 'OPERATION_UNKNOWN_RECONCILE_NO_RETRY'
        print(json.dumps({'status': safe}))
        raise SystemExit(1)
