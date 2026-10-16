"""Fixed self-only empty cgroup setup qualification. No learner or foreign moves."""
import time
import hashlib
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


class GuardFailure(Exception):
    pass


def require(condition):
    if not condition:
        raise GuardFailure()


def tokens(value):
    parts = value.split()
    require(len(parts) <= 128 and len(set(parts)) == len(parts) and all(re.fullmatch(r'[a-z][a-z0-9_]*', p) for p in parts))
    return frozenset(parts)


def pids(value):
    parts = value.splitlines()
    require(all(re.fullmatch(r'[1-9][0-9]{0,19}', p) for p in parts))
    return set(int(p) for p in parts)


def self_identity():
    raw = read_at('/proc/self/stat', 8192)
    left, right = raw.find('('), raw.rfind(')')
    require(left > 0 and right > left and raw[:left].strip() == str(os.getpid()))
    tail = raw[right + 1:].split()
    require(len(tail) >= 20 and tail[19].isdigit())
    return os.getpid(), int(tail[19])


def identity(fd):
    info = os.fstat(fd)
    require(stat.S_ISDIR(info.st_mode) and info.st_uid == 0 and not info.st_mode & 0o022)
    return info.st_dev, info.st_ino


def children(fd):
    result, count, size = set(), 0, 0
    with os.scandir(fd) as entries:
        for entry in entries:
            count += 1
            size += len(os.fsencode(entry.name))
            require(count <= 512 and size <= 65536)
            info = entry.stat(follow_symlinks=False)
            require(not stat.S_ISLNK(info.st_mode))
            if stat.S_ISDIR(info.st_mode):
                result.add(entry.name)
            else:
                require(stat.S_ISREG(info.st_mode))
    return result


def write_at(fd, name, value):
    output = os.open(name, os.O_WRONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=fd)
    try:
        require(stat.S_ISREG(os.fstat(output).st_mode))
        raw = value.encode('ascii')
        require(os.write(output, raw) == len(raw))
    finally:
        os.close(output)


class Experiment:
    def __init__(self, nonce):
        self.nonce = nonce
        self.started = time.monotonic()
        self.deadline = self.started + 2
        self.parent = None
        self.parent_witness = None
        self.parts = None
        self.device = None
        self.own = None
        self.baseline = None
        self.groups = {}
        self.stage = 'GUARDED'
        self.pending = False
        self.mutated = False
        self.result = dict(stage='GUARDED', outcome='GUARD_BLOCKED', cleanup='NOT_NEEDED',
                           failure='NONE', baselineHash=None, guarded=False, supervisorCreated=False,
                           selfMoved=False, memoryAdded=False, learnerCreated=False, configured=False,
                           learnerRemoved=False, controllerRestored=False, selfRestored=False,
                           supervisorRemoved=False, ownershipAttested='NOT_VERIFIED', phasesMs={})

    def check(self):
        require(time.monotonic() < self.deadline)

    def read(self, fd, name, limit=4096):
        self.check()
        return read_at(name, limit, fd)

    def parent_check(self):
        self.check()
        require(identity(self.parent) == self.parent_witness and self_identity() == self.own)
        fresh = open_parent(self.parts, self.device)
        try:
            require(identity(fresh) == self.parent_witness)
        finally:
            os.close(fresh)

    def witness(self, name):
        self.parent_check()
        fd, expected = self.groups[name]
        require(identity(fd) == expected)
        entry = os.stat(name, dir_fd=self.parent, follow_symlinks=False)
        require((entry.st_dev, entry.st_ino) == expected and stat.S_ISDIR(entry.st_mode) and entry.st_uid == 0 and not entry.st_mode & 0o022)
        return fd

    def action(self, stage, callback):
        self.check()
        self.stage = stage
        self.pending = True
        self.mutated = True
        start = time.monotonic()
        callback()
        self.result['phasesMs'][stage] = max(0, (time.monotonic() - start) * 1000)
        self.pending = False

    def parent_state(self, expected_pids, expected_children, expected_controllers):
        self.parent_check()
        require(pids(self.read(self.parent, 'cgroup.procs', 8192)) == expected_pids)
        self.check()
        require(children(self.parent) == expected_children)
        require(tokens(self.read(self.parent, 'cgroup.subtree_control')) == expected_controllers)

    def membership(self, expected):
        self.check()
        parts, device, _, _ = resolve_contract(read_at('/proc/self/cgroup', 4096), read_at('/proc/self/mountinfo', 131072))
        require(device == self.device and parts == expected)

    def create(self, name):
        self.parent_check()
        self.action('CREATE_' + ('SUPERVISOR' if 'supervisor' in name else 'LEARNER'), lambda: os.mkdir(name, 0o755, dir_fd=self.parent))
        # If open/witness fails after mkdir, ownership is uncertain: never adopt/remove by name alone.
        self.pending = True
        fd = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=self.parent)
        try:
            witness = identity(fd)
            require(witness[0] == self.parent_witness[0])
            self.groups[name] = (fd, witness)
            self.witness(name)
            require(not pids(self.read(fd, 'cgroup.procs', 8192)) and not children(fd))
        except Exception:
            if name not in self.groups:
                os.close(fd)
            raise
        self.pending = False
        return fd

    def remove(self, name):
        fd = self.witness(name)
        require(not pids(self.read(fd, 'cgroup.procs', 8192)) and not children(fd))
        self.action('REMOVE_' + ('SUPERVISOR' if 'supervisor' in name else 'LEARNER'), lambda: os.rmdir(name, dir_fd=self.parent))
        self.pending = True
        try:
            os.stat(name, dir_fd=self.parent, follow_symlinks=False)
        except FileNotFoundError:
            pass
        else:
            raise GuardFailure()
        self.pending = False
        os.close(fd)
        del self.groups[name]

    def execute(self):
        supervisor = 'feedcode-supervisor-' + uuid.UUID(self.nonce).hex
        learner = 'feedcode-learner-' + uuid.UUID(self.nonce).hex
        try:
            self.own = self_identity()
            self.parts, self.device, read_only, _ = resolve_contract(read_at('/proc/self/cgroup', 4096), read_at('/proc/self/mountinfo', 131072))
            require(not read_only)
            self.parent = open_parent(self.parts, self.device)
            self.parent_witness = identity(self.parent)
            require(self.read(self.parent, 'cgroup.type', 256).strip() == 'domain')
            require('memory' in tokens(self.read(self.parent, 'cgroup.controllers')))
            self.baseline = tokens(self.read(self.parent, 'cgroup.subtree_control'))
            require('memory' not in self.baseline)
            for name in ('memory.max', 'memory.swap.max', 'memory.oom.group'):
                require(re.fullmatch(r'(max|[0-9]+)\n?', self.read(self.parent, name, 256)) is not None)
            self.parent_state({self.own[0]}, set(), self.baseline)
            self.result['guarded'] = True
            self.result['baselineHash'] = hashlib.sha256(' '.join(sorted(self.baseline)).encode('ascii')).hexdigest()
            self.parent_state({self.own[0]}, set(), self.baseline)
            sfd = self.create(supervisor)
            self.result['supervisorCreated'] = True
            self.parent_state({self.own[0]}, {supervisor}, self.baseline)
            self.witness(supervisor)
            self.action('MOVE_SELF', lambda: write_at(sfd, 'cgroup.procs', str(self.own[0])))
            self.pending = True
            self.membership(self.parts + [supervisor])
            require(pids(self.read(sfd, 'cgroup.procs', 8192)) == {self.own[0]})
            self.parent_state(set(), {supervisor}, self.baseline)
            self.result['selfMoved'] = True
            self.pending = False
            self.parent_state(set(), {supervisor}, self.baseline)
            self.action('ENABLE_MEMORY', lambda: write_at(self.parent, 'cgroup.subtree_control', '+memory'))
            self.pending = True
            self.parent_state(set(), {supervisor}, self.baseline | {'memory'})
            self.result['memoryAdded'] = True
            self.pending = False
            lfd = self.create(learner)
            self.result['learnerCreated'] = True
            self.parent_state(set(), {supervisor, learner}, self.baseline | {'memory'})
            for name, value in (('memory.max', '536870912'), ('memory.swap.max', '0'), ('memory.oom.group', '1')):
                self.parent_state(set(), {supervisor, learner}, self.baseline | {'memory'})
                self.membership(self.parts + [supervisor])
                self.witness(learner)
                require(not pids(self.read(lfd, 'cgroup.procs', 8192)) and not children(lfd))
                self.action('CONFIGURE_LEARNER', lambda n=name, v=value: write_at(lfd, n, v))
                require(self.read(lfd, name, 256).strip() == value)
            self.result['configured'] = True
            self.result['outcome'] = 'FAILED_CLEAN'
        except Exception as error:
            self.result['failure'] = 'GUARD_OR_DEADLINE' if isinstance(error, GuardFailure) else error_state(error)
        finally:
            try:
                if self.pending:
                    raise GuardFailure()
                if learner in self.groups:
                    self.parent_state(set(), {supervisor, learner}, self.baseline | {'memory'})
                    self.remove(learner)
                    self.result['learnerRemoved'] = True
                if self.result['memoryAdded']:
                    sfd = self.witness(supervisor)
                    self.membership(self.parts + [supervisor])
                    require(pids(self.read(sfd, 'cgroup.procs', 8192)) == {self.own[0]} and not children(sfd))
                    self.parent_state(set(), {supervisor}, self.baseline | {'memory'})
                    self.action('DISABLE_MEMORY', lambda: write_at(self.parent, 'cgroup.subtree_control', '-memory'))
                    self.pending = True
                    self.parent_state(set(), {supervisor}, self.baseline)
                    self.result['controllerRestored'] = True
                    self.pending = False
                if self.result['selfMoved']:
                    sfd = self.witness(supervisor)
                    require(pids(self.read(sfd, 'cgroup.procs', 8192)) == {self.own[0]})
                    self.parent_state(set(), {supervisor}, self.baseline)
                    self.action('RESTORE_SELF', lambda: write_at(self.parent, 'cgroup.procs', str(self.own[0])))
                    self.pending = True
                    self.membership(self.parts)
                    self.parent_state({self.own[0]}, {supervisor}, self.baseline)
                    self.result['selfRestored'] = True
                    self.pending = False
                if supervisor in self.groups:
                    self.parent_state({self.own[0]}, {supervisor}, self.baseline)
                    self.remove(supervisor)
                    self.result['supervisorRemoved'] = True
                if self.mutated:
                    self.parent_state({self.own[0]}, set(), self.baseline)
                    self.result['cleanup'] = 'COMPLETE'
                    self.result['outcome'] = 'EMPTY_GROUP_SETUP_AND_CLEANUP_VERIFIED_NOT_DSA' if self.result['configured'] else 'FAILED_CLEAN'
            except Exception:
                self.result.update(cleanup='UNCERTAIN', outcome='CLEANUP_UNCERTAIN')
            for fd, _ in self.groups.values():
                os.close(fd)
            if self.parent is not None:
                os.close(self.parent)
        self.result['stage'] = self.stage
        self.result['totalMs'] = max(0, (time.monotonic() - self.started) * 1000)
        return self.result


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
        result = dict(format='feedcode-cgroup-self-bootstrap-result-v1', nonce=nonce, uids=list(os.getresuid()), linux=True, experiment=Experiment(nonce).execute())
        raw = json.dumps(result, ensure_ascii=True, sort_keys=True, separators=(',', ':')).encode('ascii')
        if len(raw) > 4096:
            return 79
        output = os.open('cgroup-self-bootstrap.json', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=fd)
        try:
            os.fchmod(output, 0o600)
            if os.write(output, raw) != len(raw):
                return 79
        finally:
            os.close(output)
        return 0 if result['experiment']['outcome'] == 'EMPTY_GROUP_SETUP_AND_CLEANUP_VERIFIED_NOT_DSA' else 79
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
    except (ValueError, AttributeError):
        return 78
    try:
        return run(nonce)
    except Exception:
        return 79


if __name__ == '__main__':
    sys.exit(main())
