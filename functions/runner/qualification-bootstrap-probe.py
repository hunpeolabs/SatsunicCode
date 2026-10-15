"""Fixed owned qualification metadata only. No learner, child, shell or network."""
import os
import sys
import stat
import json
import uuid
import pwd
import hashlib
import types
from pathlib import Path

ROOT = Path('/run/feedcode')
MEMORY = Path('/opt/satscode/memory-group.py')
MEMORY_SHA = '9e3d17b9e3d32465032c58c4074139d2778131980763ebaea2cf9d47bd6ae802'


def root_guard():
    if sys.platform != 'linux' or os.getresuid() != (0, 0, 0) or os.getuid() != 0 or os.geteuid() != 0:
        return 77
    if any(value and (any(marker in key.upper() for marker in ('TOKEN', 'SECRET', 'PASSWORD', 'CREDENTIAL')) or
                     key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        return 78
    return 0


def read_fixed(path, limit, require_root_owner=True):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or (require_root_owner and (info.st_uid != 0 or info.st_mode & 0o022)):
            raise RuntimeError('UNSAFE_METADATA_FILE')
        raw = os.read(fd, limit + 1)
        if len(raw) > limit:
            raise RuntimeError('OVERSIZE_METADATA_FILE')
        return raw
    finally:
        os.close(fd)


def sudo_package():
    raw = read_fixed('/var/lib/dpkg/status', 2097152).decode('utf8', 'strict')
    return any('Package: sudo' in block.splitlines() and 'Status: install ok installed' in block.splitlines()
               for block in raw.split('\n\n'))


def cgroup_metadata():
    raw = read_fixed('/proc/self/cgroup', 4096).decode('ascii', 'strict')
    memberships = [line[3:] for line in raw.splitlines() if line.startswith('0::')]
    if len(memberships) != 1 or not memberships[0].startswith('/') or '..' in memberships[0].split('/'):
        return False, False
    mount = Path('/sys/fs/cgroup')
    parent = mount / memberships[0].lstrip('/')
    if parent.is_symlink() or not parent.resolve().is_relative_to(mount.resolve()):
        return False, False
    try:
        enabled = 'memory' in read_fixed(parent / 'cgroup.subtree_control', 4096, require_root_owner=False).decode('ascii', 'strict').split()
    except Exception:
        return True, False
    return True, enabled


def empty_group():
    result = dict(membershipValid=False, memoryControllerEnabled=False, created=False, configured=False,
                  empty=False, removed=False, failure='MEMBERSHIP_UNAVAILABLE')
    group = None
    try:
        result['membershipValid'], result['memoryControllerEnabled'] = cgroup_metadata()
        if not result['membershipValid']:
            return result
        result['failure'] = 'MEMORY_CONTROLLER_UNAVAILABLE'
        if not result['memoryControllerEnabled']:
            return result
        result['failure'] = 'MEMORY_MODULE_INVALID'
        raw = read_fixed(MEMORY, 65536)
        if hashlib.sha256(raw).hexdigest() != MEMORY_SHA:
            return result
        module = types.ModuleType('owned_memory_group')
        exec(compile(raw, str(MEMORY), 'exec'), module.__dict__)
        result['failure'] = 'GROUP_CONFIGURATION_FAILED'
        group = module.LearnerMemoryGroup.__new__(module.LearnerMemoryGroup)
        group.__init__()
        result.update(created=True, configured=True)
        result['empty'] = group._read('cgroup.procs').strip() == ''
        if not result['empty']:
            result['failure'] = 'GROUP_NOT_EMPTY'
    except Exception:
        pass
    finally:
        if group is not None:
            path = getattr(group, 'path', None)
            fd = getattr(group, 'fd', None)
            if path is not None:
                try:
                    if not isinstance(fd, int) or isinstance(fd, bool):
                        raise RuntimeError('NO_CREATION_WITNESS')
                    witness = os.fstat(fd)
                    info = path.lstat()
                    if (witness.st_dev, witness.st_ino) != (info.st_dev, info.st_ino) or not stat.S_ISDIR(witness.st_mode) or witness.st_uid != 0 or witness.st_mode & 0o022:
                        raise RuntimeError('FOREIGN_GROUP_WITNESS')
                    suffix = path.name.removeprefix('feedcode-learner-')
                    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022 or \
                            not path.name.startswith('feedcode-learner-') or len(suffix) != 32 or \
                            any(c not in '0123456789abcdef' for c in suffix) or \
                            not path.resolve().is_relative_to(Path('/sys/fs/cgroup').resolve()):
                        raise RuntimeError('OWNED_GROUP_NOT_VERIFIED')
                    result['created'] = True
                    if group._read('cgroup.procs').strip() != '':
                        result['failure'] = 'GROUP_NOT_EMPTY'
                        raise RuntimeError('OWNED_GROUP_NOT_EMPTY')
                    result['empty'] = True
                    if isinstance(fd, int):
                        os.close(fd)
                        fd = None
                    path.rmdir()
                    result['removed'] = True
                except Exception:
                    if result['failure'] != 'GROUP_NOT_EMPTY':
                        result['failure'] = 'GROUP_CLEANUP_UNCERTAIN'
            if isinstance(fd, int):
                try:
                    os.close(fd)
                except OSError:
                    pass
    if all(result[key] for key in ('membershipValid', 'memoryControllerEnabled', 'created', 'configured', 'empty', 'removed')):
        result['failure'] = 'NONE'
    return result


def run(nonce):
    info = ROOT.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != 0 or stat.S_IMODE(info.st_mode) != 0o700:
        return 78
    marker = os.open(ROOT / 'job-claimed', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600)
    os.close(marker)
    result = dict(format='feedcode-bootstrap-probe-result-v1', nonce=nonce, uids=list(os.getresuid()),
                  linux=True, sudoBinary=False, sudoPackageInstalled=False, ubuntuAccount=False,
                  cgroup=dict(membershipValid=False, memoryControllerEnabled=False, created=False, configured=False, empty=False, removed=False, failure='NOT_CHECKED'), outcome='FAILED')
    try:
        result['sudoBinary'] = any(Path(p).is_file() and os.access(p, os.X_OK) for p in ('/usr/bin/sudo', '/bin/sudo'))
        result['sudoPackageInstalled'] = sudo_package()
        try:
            pwd.getpwnam('ubuntu')
            result['ubuntuAccount'] = True
        except KeyError:
            pass
        result['cgroup'] = empty_group()
        if result['cgroup']['failure'] == 'NONE':
            result['outcome'] = 'PASSED_METADATA_ONLY'
    except Exception:
        pass
    raw = json.dumps(result, ensure_ascii=True, sort_keys=True, separators=(',', ':')).encode('ascii')
    if len(raw) > 4096:
        return 79
    fd = os.open(ROOT / 'bootstrap-probe.json', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600)
    try:
        os.fchmod(fd, 0o600)
        if os.write(fd, raw) != len(raw):
            return 79
    finally:
        os.close(fd)
    return 0 if result['outcome'] == 'PASSED_METADATA_ONLY' else 79


def main():
    guard = root_guard()
    if guard:
        return guard
    if len(sys.argv) != 2:
        return 78
    nonce = sys.argv[1]
    try:
        if str(uuid.UUID(nonce)) != nonce:
            return 78
    except (ValueError, AttributeError):
        return 78
    try:
        return run(nonce)
    except Exception:
        return 79


if __name__ == '__main__':
    sys.exit(main())
