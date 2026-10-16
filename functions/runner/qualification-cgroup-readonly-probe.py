"""Fixed read-only cgroup contract diagnostic. Never creates or changes cgroups."""
import errno
import json
import os
import re
import stat
import sys
import uuid

MOUNT = '/sys/fs/cgroup'
ROOT = '/run/feedcode'
STATES = ('OK', 'MISSING', 'PERMISSION_DENIED', 'NOT_REGULAR', 'SYMLINK_REJECTED',
          'OVERSIZE', 'DECODE_INVALID', 'OTHER_IO')


class ReadFailure(Exception):
    def __init__(self, state):
        self.state = state


def error_state(error):
    if isinstance(error, ReadFailure):
        return error.state
    if isinstance(error, UnicodeError):
        return 'DECODE_INVALID'
    if isinstance(error, OSError):
        return {errno.ENOENT: 'MISSING', errno.EACCES: 'PERMISSION_DENIED',
                errno.EPERM: 'PERMISSION_DENIED', errno.ELOOP: 'SYMLINK_REJECTED'}.get(error.errno, 'OTHER_IO')
    return 'OTHER_IO'


def read_at(path, limit, directory=None):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=directory)
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise ReadFailure('NOT_REGULAR')
        chunks, size = [], 0
        while size <= limit:
            raw = os.read(fd, min(4096, limit + 1 - size))
            if not raw:
                break
            chunks.append(raw)
            size += len(raw)
        if size > limit:
            raise ReadFailure('OVERSIZE')
        return b''.join(chunks).decode('ascii', 'strict')
    finally:
        os.close(fd)


def safe_parts(value):
    if not value.startswith('/') or len(value) > 4096 or '\x00' in value:
        raise ValueError('PATH_INVALID')
    parts = value.split('/')[1:]
    if value == '/':
        return []
    if len(parts) > 128 or any(not part or part in ('.', '..') or len(part) > 255 or
                               any(ord(c) < 32 or ord(c) > 126 for c in part) for part in parts):
        raise ValueError('PATH_INVALID')
    return parts


def unescape(value):
    # Only the four escapes emitted by the kernel mountinfo interface are accepted.
    if re.search(r'\\(?!040|011|012|134)', value):
        raise ValueError('ESCAPE_INVALID')
    return re.sub(r'\\(040|011|012|134)', lambda m: chr(int(m.group(1), 8)), value)


def resolve_contract(membership_raw, mounts_raw):
    lines = membership_raw.splitlines()
    if len(lines) > 256:
        raise ValueError('MEMBERSHIP_INVALID')
    memberships = [line[3:] for line in lines if line.startswith('0::')]
    if len(memberships) != 1:
        raise ValueError('MEMBERSHIP_INVALID')
    member = safe_parts(memberships[0])
    mount_lines = mounts_raw.splitlines()
    if len(mount_lines) > 2048:
        raise ValueError('MOUNT_INVALID')
    selected = []
    for line in mount_lines:
        fields = line.split(' ')
        if len(fields) > 256 or ' - ' not in line:
            raise ValueError('MOUNT_INVALID')
        separator = fields.index('-')
        if separator < 6 or len(fields) != separator + 4:
            raise ValueError('MOUNT_INVALID')
        point = unescape(fields[4])
        if point == MOUNT:
            selected.append(fields)
    if len(selected) != 1:
        raise ValueError('MOUNT_AMBIGUOUS' if selected else 'MOUNT_MISSING')
    fields = selected[0]
    separator = fields.index('-')
    if fields[separator + 1] != 'cgroup2' or not re.fullmatch(r'[0-9]+:[0-9]+', fields[2]):
        raise ValueError('MOUNT_INVALID')
    mount_root = safe_parts(unescape(fields[3]))
    # A non-root subtree with namespace-relative membership cannot be disambiguated safely.
    if member[:len(mount_root)] != mount_root:
        raise ValueError('MAPPING_UNRESOLVED')
    relative = member[len(mount_root):]
    return relative, fields[2], 'ro' in fields[5].split(',') or 'ro' in fields[separator + 3].split(','), not member


def open_parent(parts, device):
    # Every component including the fixed mount prefix is traversed without following links.
    fd = os.open('/', os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC | os.O_NOFOLLOW)
    try:
        for depth, component in enumerate(['sys', 'fs', 'cgroup'] + parts):
            entry = os.stat(component, dir_fd=fd, follow_symlinks=False)
            if stat.S_ISLNK(entry.st_mode):
                raise ReadFailure('SYMLINK_REJECTED')
            new = os.open(component, os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = new
            if depth >= 2:
                info = os.fstat(fd)
                if f'{os.major(info.st_dev)}:{os.minor(info.st_dev)}' != device:
                    raise ValueError('MOUNT_IDENTITY_MISMATCH')
        result = fd
        fd = None
        return result
    finally:
        if fd is not None:
            os.close(fd)


def observation(fd, name, limit, parser):
    try:
        value = parser(read_at(name, limit, fd))
        return {'readState': 'OK', 'value': value}
    except Exception as error:
        return {'readState': error_state(error), 'value': None}


def controller(value):
    tokens = value.split()
    if len(tokens) > 128 or any(not re.fullmatch(r'[a-z][a-z0-9_]*', token) for token in tokens) or len(set(tokens)) != len(tokens):
        raise ReadFailure('DECODE_INVALID')
    return 'memory' in tokens


def group_type(value):
    value = value.strip()
    if value not in ('domain', 'threaded', 'domain threaded', 'domain invalid'):
        raise ReadFailure('DECODE_INVALID')
    return value.upper().replace(' ', '_')


def processes(value):
    lines = value.splitlines()
    if any(not re.fullmatch(r'[1-9][0-9]{0,19}', line) for line in lines):
        raise ReadFailure('DECODE_INVALID')
    return bool(lines)


def interface(value):
    if not re.fullmatch(r'(max|[0-9]+)\n?', value):
        raise ReadFailure('DECODE_INVALID')
    return True


def diagnostic():
    result = dict(mappingState='NOT_CHECKED', metadataReadState='OK', selectedParentExists=None,
                  selectedParentDirectory=None, membershipAtVisibleRoot=None, parentAtVisibleMountRoot=None,
                  ownerIsRoot=None, groupWritable=None, otherWritable=None, mountReadOnly=None,
                  ownershipAttested='NOT_VERIFIED', memoryAvailable={'readState': 'OTHER_IO', 'value': None},
                  memoryEnabledForChildren={'readState': 'OTHER_IO', 'value': None},
                  groupType={'readState': 'OTHER_IO', 'value': None}, directProcessesPresent={'readState': 'OTHER_IO', 'value': None},
                  interfaces={name: {'readState': 'OTHER_IO', 'value': None} for name in ('memory.max', 'memory.swap.max', 'memory.oom.group')})
    fd = None
    try:
        member = read_at('/proc/self/cgroup', 4096)
        mounts = read_at('/proc/self/mountinfo', 131072)
        parts, device, read_only, visible_root = resolve_contract(member, mounts)
        result.update(mappingState='MAPPED', membershipAtVisibleRoot=visible_root,
                      parentAtVisibleMountRoot=not parts, mountReadOnly=read_only)
        try:
            fd = open_parent(parts, device)
        except (OSError, ReadFailure) as error:
            result['metadataReadState'] = error_state(error)
            result['mappingState'] = 'PARENT_UNAVAILABLE'
            if isinstance(error, OSError) and error.errno == errno.ENOENT:
                result['selectedParentExists'] = False
            if isinstance(error, OSError) and error.errno == errno.ENOTDIR:
                result['selectedParentDirectory'] = False
            return result
        info = os.fstat(fd)
        result.update(selectedParentExists=True, selectedParentDirectory=True, ownerIsRoot=info.st_uid == 0,
                      groupWritable=bool(info.st_mode & 0o020), otherWritable=bool(info.st_mode & 0o002))
        result['memoryAvailable'] = observation(fd, 'cgroup.controllers', 4096, controller)
        result['memoryEnabledForChildren'] = observation(fd, 'cgroup.subtree_control', 4096, controller)
        result['groupType'] = observation(fd, 'cgroup.type', 256, group_type)
        result['directProcessesPresent'] = observation(fd, 'cgroup.procs', 8192, processes)
        for name in result['interfaces']:
            result['interfaces'][name] = observation(fd, name, 256, interface)
    except ValueError as error:
        code = error.args[0] if error.args else ''
        allowed = ('PATH_INVALID', 'ESCAPE_INVALID', 'MEMBERSHIP_INVALID', 'MOUNT_INVALID',
                   'MOUNT_AMBIGUOUS', 'MOUNT_MISSING', 'MAPPING_UNRESOLVED', 'MOUNT_IDENTITY_MISMATCH')
        result['mappingState'] = code if code in allowed else 'MAPPING_UNRESOLVED'
    except Exception as error:
        result.update(mappingState='METADATA_UNAVAILABLE', metadataReadState=error_state(error))
    finally:
        if fd is not None:
            os.close(fd)
    return result


def root_guard():
    if sys.platform != 'linux' or os.getresuid() != (0, 0, 0) or os.getuid() != 0 or os.geteuid() != 0:
        return 77
    if any(value and (any(marker in key.upper() for marker in ('TOKEN', 'SECRET', 'PASSWORD', 'CREDENTIAL')) or
                     key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        return 78
    return 0


def run(nonce):
    fd = os.open(ROOT, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC)
    try:
        info = os.fstat(fd)
        if info.st_uid != 0 or stat.S_IMODE(info.st_mode) != 0o700:
            return 78
        marker = os.open('job-claimed', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=fd)
        os.close(marker)
        cgroup = diagnostic()
        observations = [cgroup[key] for key in ('memoryAvailable', 'memoryEnabledForChildren', 'groupType', 'directProcessesPresent')] + list(cgroup['interfaces'].values())
        complete = cgroup['mappingState'] == 'MAPPED' and cgroup['selectedParentDirectory'] is True and all(item['readState'] == 'OK' for item in observations)
        result = dict(format='feedcode-cgroup-readonly-result-v1', nonce=nonce, uids=list(os.getresuid()), linux=True,
                      cgroup=cgroup, outcome='READ_ONLY_METADATA_COMPLETE' if complete else 'READ_ONLY_METADATA_INCOMPLETE')
        raw = json.dumps(result, ensure_ascii=True, sort_keys=True, separators=(',', ':')).encode('ascii')
        if len(raw) > 4096:
            return 79
        output = os.open('cgroup-readonly.json', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=fd)
        try:
            os.fchmod(output, 0o600)
            if os.write(output, raw) != len(raw):
                return 79
        finally:
            os.close(output)
        return 0 if complete else 79
    finally:
        os.close(fd)


def main():
    guard = root_guard()
    if guard:
        return guard
    if len(sys.argv) != 2:
        return 78
    try:
        nonce = sys.argv[1]
        if str(uuid.UUID(nonce)) != nonce:
            return 78
        return run(nonce)
    except Exception:
        return 79


if __name__ == '__main__':
    sys.exit(main())
