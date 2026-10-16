"""Fixed preflight guard diagnostic. Read-only cgroups; no learner or process moves."""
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


# Ordered compact protocol indices. The operator schema pins the same exact list.
GUARDS = ('SELF_STAT_READ', 'SELF_STAT_PARSE', 'MEMBERSHIP_READ', 'MEMBERSHIP_PARSE',
          'MOUNTINFO_READ', 'MOUNT_MAP', 'MOUNT_WRITABLE', 'PARENT_OPEN', 'PARENT_TYPE',
          'PARENT_DEVICE', 'PARENT_OWNER', 'PARENT_MODE', 'DOMAIN_READ', 'DOMAIN_PARSE',
          'DOMAIN_REQUIRED', 'CONTROLLERS_READ', 'CONTROLLERS_PARSE', 'MEMORY_AVAILABLE',
          'SUBTREE_READ', 'SUBTREE_PARSE', 'MEMORY_DISABLED', 'MEMORY_MAX_READ',
          'MEMORY_MAX_PARSE', 'MEMORY_SWAP_READ', 'MEMORY_SWAP_PARSE', 'MEMORY_OOM_READ',
          'MEMORY_OOM_PARSE', 'PARENT_FD_RECHECK', 'SELF_ID_RECHECK', 'PARENT_PATH_OPEN',
          'PARENT_PATH_WITNESS', 'DIRECT_PID_READ', 'DIRECT_PID_PARSE', 'DIRECT_PID_SINGLETON',
          'CHILD_SCAN_READ', 'NO_CHILDREN', 'BASELINE_RECHECK_READ', 'BASELINE_RECHECK_PARSE',
          'BASELINE_UNCHANGED', 'DEADLINE_RECHECK')
REASONS = ('NOT_REACHED', 'PASS', 'REJECTED', 'MISSING', 'PERMISSION_DENIED',
           'SYMLINK_REJECTED', 'NOT_REGULAR', 'NOT_DIRECTORY', 'OVERSIZE', 'DECODE_INVALID',
           'IO_ERROR', 'UNKNOWN_ERRNO', 'DEADLINE_EXCEEDED', 'STAT_PID_INVALID',
           'STAT_COMM_INVALID', 'STAT_FIELDS_INVALID', 'STAT_STARTTIME_INVALID',
           'MEMBERSHIP_INVALID', 'PATH_INVALID', 'ESCAPE_INVALID', 'MOUNT_INVALID',
           'MOUNT_AMBIGUOUS', 'MOUNT_MISSING', 'MAPPING_UNRESOLVED', 'MOUNT_IDENTITY_MISMATCH',
           'TOKENS_INVALID', 'TYPE_INVALID', 'VALUE_INVALID', 'PID_INVALID',
           'SCAN_SYMLINK', 'SCAN_TYPE_INVALID', 'SCAN_ENTRY_OVERFLOW', 'SCAN_BYTES_OVERFLOW',
           'INTERNAL_DIAGNOSTIC_ERROR')


class DiagnosticFailure(Exception):
    def __init__(self, code):
        self.code = code


def checked(condition, code):
    if not condition:
        raise DiagnosticFailure(code)


def parse_stat(raw):
    left, right = raw.find('('), raw.rfind(')')
    checked(left > 0 and raw[:left].strip() == str(os.getpid()), 'STAT_PID_INVALID')
    checked(right > left, 'STAT_COMM_INVALID')
    tail = raw[right + 1:].split()
    checked(len(tail) >= 20, 'STAT_FIELDS_INVALID')
    checked(tail[19].isdigit(), 'STAT_STARTTIME_INVALID')
    return os.getpid(), int(tail[19])


def parse_member(raw):
    checked(len(raw.splitlines()) <= 256, 'MEMBERSHIP_INVALID')
    items = [line[3:] for line in raw.splitlines() if line.startswith('0::')]
    checked(len(items) == 1, 'MEMBERSHIP_INVALID')
    safe_parts(items[0])
    return raw


def parse_tokens(raw):
    parts = raw.split()
    checked(len(parts) <= 128 and len(set(parts)) == len(parts) and all(re.fullmatch(r'[a-z][a-z0-9_]*', value) for value in parts), 'TOKENS_INVALID')
    return frozenset(parts)


def parse_type(raw):
    value = raw.strip()
    checked(value in ('domain', 'threaded', 'domain threaded', 'domain invalid'), 'TYPE_INVALID')
    return value.upper().replace(' ', '_')


def parse_value(raw):
    checked(re.fullmatch(r'(max|[0-9]+)\n?', raw) is not None, 'VALUE_INVALID')
    return 'MAX' if raw.strip() == 'max' else 'NUMERIC'


def parse_pids(raw):
    lines = raw.splitlines()
    checked(all(re.fullmatch(r'(0|[1-9][0-9]{0,19})', value) for value in lines), 'PID_INVALID')
    return set(int(value) for value in lines)


def scan_children(fd):
    count, size, child_count = 0, 0, 0
    with os.scandir(fd) as entries:
        for entry in entries:
            count += 1
            size += len(os.fsencode(entry.name))
            checked(count <= 512, 'SCAN_ENTRY_OVERFLOW')
            checked(size <= 65536, 'SCAN_BYTES_OVERFLOW')
            mode = entry.stat(follow_symlinks=False).st_mode
            checked(not stat.S_ISLNK(mode), 'SCAN_SYMLINK')
            checked(stat.S_ISDIR(mode) or stat.S_ISREG(mode), 'SCAN_TYPE_INVALID')
            child_count += int(stat.S_ISDIR(mode))
    return 'ZERO' if child_count == 0 else 'ONE' if child_count == 1 else 'MANY'


def reason(error):
    if isinstance(error, DiagnosticFailure):
        return error.code if error.code in REASONS else 'INTERNAL_DIAGNOSTIC_ERROR'
    if isinstance(error, UnicodeError):
        return 'DECODE_INVALID'
    if isinstance(error, ValueError):
        return error.args[0] if error.args and error.args[0] in REASONS else 'INTERNAL_DIAGNOSTIC_ERROR'
    if isinstance(error, ReadFailure):
        return error.state if error.state in REASONS else 'INTERNAL_DIAGNOSTIC_ERROR'
    if isinstance(error, UnicodeError):
        return 'DECODE_INVALID'
    if isinstance(error, OSError):
        return {errno.ENOENT:'MISSING', errno.EACCES:'PERMISSION_DENIED', errno.EPERM:'PERMISSION_DENIED',
                errno.ELOOP:'SYMLINK_REJECTED', errno.ENOTDIR:'NOT_DIRECTORY', errno.EIO:'IO_ERROR'}.get(error.errno, 'UNKNOWN_ERRNO')
    return 'INTERNAL_DIAGNOSTIC_ERROR'


class Diagnostic:
    def __init__(self):
        self.started = time.monotonic()
        self.deadline = self.started + 2
        self.fd = None
        self.parts = self.device = self.witness = None
        self.trusted = False
        self.states = dict.fromkeys(GUARDS, 'NOT_REACHED')
        self.first_failed = None
        self.last_verified = None
        self.success_history = []
        self.values = dict(ownPidListed=None, foreignPidPresent=None, zeroPidPresent=None,
                           pidCountBucket='UNKNOWN', childCountBucket='UNKNOWN', groupType='UNKNOWN',
                           memoryAvailable=None, memoryEnabledForChildren=None, mountReadOnly=None,
                           membershipAtVisibleRoot=None, parentAtVisibleMountRoot=None, parentExists=None,
                           parentDirectory=None, sameDevice=None, ownerIsRoot=None, groupWritable=None,
                           otherWritable=None, ownIdentityStable=None, parentIdentityStable=None,
                           baselineUnchanged=None, baselineHash=None,
                           memoryMaxClass='UNKNOWN', memorySwapClass='UNKNOWN', memoryOomClass='UNKNOWN')

    def step(self, key, callback, predicate=False):
        try:
            checked(time.monotonic() < self.deadline, 'DEADLINE_EXCEEDED')
            value = callback()
            status = 'REJECTED' if predicate and not value else 'PASS'
        except Exception as error:
            value, status = None, reason(error)
        if self.states[key] in ('NOT_REACHED', 'PASS'):
            self.states[key] = status
        if status == 'PASS':
            self.last_verified = key
            self.success_history.append(key)
        elif self.first_failed is None:
            self.first_failed = key
        return value

    def safe(self):
        if not self.trusted:
            return False
        self.values['parentIdentityStable'] = None
        info = self.step('PARENT_FD_RECHECK', lambda:os.fstat(self.fd))
        if info is None:
            self.trusted = False
            return False
        same = self.step('PARENT_FD_RECHECK', lambda:(info.st_dev,info.st_ino)==self.witness and stat.S_ISDIR(info.st_mode) and info.st_uid==0 and not info.st_mode & 0o022, True)
        fresh = self.step('PARENT_PATH_OPEN', lambda:open_parent(self.parts,self.device)) if same else None
        if fresh is None:
            self.trusted = False
            return False
        try:
            def witness_matches():
                current = os.fstat(fresh)
                return (current.st_dev,current.st_ino)==self.witness and stat.S_ISDIR(current.st_mode) and current.st_uid==0 and not current.st_mode & 0o022
            same = self.step('PARENT_PATH_WITNESS', witness_matches, True)
        finally:
            os.close(fresh)
        self.values['parentIdentityStable'] = same
        self.trusted = same is True
        return self.trusted

    def read(self, key, name, limit):
        if not self.safe():
            return None
        return self.step(key, lambda:read_at(name,limit,self.fd))

    def execute(self):
        initial = self.step('SELF_STAT_READ', lambda:read_at('/proc/self/stat',8192))
        own = self.step('SELF_STAT_PARSE', lambda:parse_stat(initial)) if initial is not None else None
        member_raw = self.step('MEMBERSHIP_READ',lambda:read_at('/proc/self/cgroup',4096))
        member = self.step('MEMBERSHIP_PARSE',lambda:parse_member(member_raw)) if member_raw is not None else None
        mounts = self.step('MOUNTINFO_READ',lambda:read_at('/proc/self/mountinfo',131072))
        mapped = self.step('MOUNT_MAP',lambda:resolve_contract(member,mounts)) if member is not None and mounts is not None else None
        try:
            if mapped is None:
                return self.finish()
            self.parts,self.device,ro,visible = mapped
            self.values.update(mountReadOnly=ro,membershipAtVisibleRoot=visible,parentAtVisibleMountRoot=not self.parts)
            self.step('MOUNT_WRITABLE',lambda:not ro,True)
            self.fd = self.step('PARENT_OPEN',lambda:open_parent(self.parts,self.device))
            if self.fd is None:
                return self.finish()
            self.values['parentExists'] = True
            info = self.step('PARENT_TYPE',lambda:os.fstat(self.fd))
            if info is None:
                return self.finish()
            self.values.update(parentDirectory=stat.S_ISDIR(info.st_mode),sameDevice=f'{os.major(info.st_dev)}:{os.minor(info.st_dev)}'==self.device,ownerIsRoot=info.st_uid==0,groupWritable=bool(info.st_mode & 0o020),otherWritable=bool(info.st_mode & 0o002))
            tests = [('PARENT_TYPE',self.values['parentDirectory']),('PARENT_DEVICE',self.values['sameDevice']),('PARENT_OWNER',self.values['ownerIsRoot']),('PARENT_MODE',not(info.st_mode & 0o022))]
            valid = [self.step(key,lambda value=value:value,True) for key,value in tests]
            if not all(value is True for value in valid):
                return self.finish()
            self.witness=(info.st_dev,info.st_ino)
            self.trusted=True
            raw=self.read('DOMAIN_READ','cgroup.type',256)
            typ=self.step('DOMAIN_PARSE',lambda:parse_type(raw)) if raw is not None else None
            if typ is not None:
                self.values['groupType']=typ
                self.step('DOMAIN_REQUIRED',lambda:typ=='DOMAIN',True)
            raw=self.read('CONTROLLERS_READ','cgroup.controllers',4096)
            available=self.step('CONTROLLERS_PARSE',lambda:parse_tokens(raw)) if raw is not None else None
            if available is not None:
                self.values['memoryAvailable']='memory' in available
                self.step('MEMORY_AVAILABLE',lambda:self.values['memoryAvailable'],True)
            raw=self.read('SUBTREE_READ','cgroup.subtree_control',4096)
            baseline=self.step('SUBTREE_PARSE',lambda:parse_tokens(raw)) if raw is not None else None
            if baseline is not None:
                self.values['memoryEnabledForChildren']='memory' in baseline
                self.values['baselineHash']=hashlib.sha256(' '.join(sorted(baseline)).encode('ascii')).hexdigest()
                self.step('MEMORY_DISABLED',lambda:not self.values['memoryEnabledForChildren'],True)
            for label,name,key in [('MEMORY_MAX','memory.max','memoryMaxClass'),('MEMORY_SWAP','memory.swap.max','memorySwapClass'),('MEMORY_OOM','memory.oom.group','memoryOomClass')]:
                raw=self.read(label+'_READ',name,256)
                value=self.step(label+'_PARSE',lambda:parse_value(raw)) if raw is not None else None
                if value is not None:
                    self.values[key]=value
            if own is not None:
                def own_same():
                    return parse_stat(read_at('/proc/self/stat',8192))==own
                self.values['ownIdentityStable']=self.step('SELF_ID_RECHECK',own_same,True)
            raw=self.read('DIRECT_PID_READ','cgroup.procs',8192)
            listed=self.step('DIRECT_PID_PARSE',lambda:parse_pids(raw)) if raw is not None else None
            if listed is not None:
                self.values.update(ownPidListed=os.getpid() in listed,foreignPidPresent=bool(listed-{os.getpid(),0}),zeroPidPresent=0 in listed,pidCountBucket='EMPTY' if not listed else 'ONE' if len(listed)==1 else 'MANY')
                self.step('DIRECT_PID_SINGLETON',lambda:listed=={os.getpid()},True)
            if self.safe():
                bucket=self.step('CHILD_SCAN_READ',lambda:scan_children(self.fd))
                if bucket is not None:
                    self.values['childCountBucket']=bucket
                    self.step('NO_CHILDREN',lambda:bucket=='ZERO',True)
            raw=self.read('BASELINE_RECHECK_READ','cgroup.subtree_control',4096)
            final=self.step('BASELINE_RECHECK_PARSE',lambda:parse_tokens(raw)) if raw is not None else None
            if final is not None and baseline is not None:
                self.values['baselineUnchanged']=self.step('BASELINE_UNCHANGED',lambda:final==baseline,True)
            self.step('DEADLINE_RECHECK',lambda:True)
            return self.finish()
        finally:
            if self.fd is not None:
                os.close(self.fd)

    def finish(self):
        if self.last_verified is not None and self.states[self.last_verified] != 'PASS':
            self.last_verified = next((key for key in reversed(self.success_history) if self.states[key] == 'PASS'), None)
        states=list(self.states.values())
        if 'INTERNAL_DIAGNOSTIC_ERROR' in states:
            outcome='INTERNAL_DIAGNOSTIC_ERROR'
        elif any(value not in ('PASS','REJECTED','NOT_REACHED') for value in states) or 'NOT_REACHED' in states:
            outcome='READ_INCOMPLETE'
        elif self.first_failed is not None:
            outcome='PREFLIGHT_GUARD_REJECTED'
        else:
            outcome='PREFLIGHT_MATCHES_SELF_ONLY_GUARDS'
        elapsed=max(0,(time.monotonic()-self.started)*1000)
        return dict(mode='READ_ONLY_PREFLIGHT_GUARDS',guardProtocol='ORDERED_GUARDS_V1',
                    guardStates=states,firstFailedGuard=self.first_failed,lastVerifiedGuard=self.last_verified,
                    observations=self.values,outcome=outcome,emptySetupNotAttempted=True,
                    ownershipAttested='NOT_VERIFIED',durationMs=elapsed,durationSeconds=elapsed/1000)


def root_guard():
    if sys.platform != 'linux' or os.getresuid() != (0, 0, 0) or os.getuid() != 0 or os.geteuid() != 0:
        return 77
    if any(value and (any(marker in key.upper() for marker in ('TOKEN', 'SECRET', 'PASSWORD', 'CREDENTIAL')) or
                     key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        return 78
    return 0


def run(nonce):
    fd=os.open(ROOT,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW|os.O_CLOEXEC)
    try:
        info=os.fstat(fd)
        if info.st_uid!=0 or stat.S_IMODE(info.st_mode)!=0o700:
            return 78
        marker=os.open('job-claimed',os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW|os.O_CLOEXEC,0o600,dir_fd=fd)
        os.close(marker)
        result=dict(format='feedcode-cgroup-preflight-readonly-result-v1',nonce=nonce,uids=list(os.getresuid()),linux=True,diagnostic=Diagnostic().execute())
        raw=json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode('ascii')
        if len(raw)>4096:
            return 79
        output=os.open('cgroup-preflight-readonly.json',os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW|os.O_CLOEXEC,0o600,dir_fd=fd)
        try:
            os.fchmod(output,0o600)
            if os.write(output,raw)!=len(raw):
                return 79
        finally:
            os.close(output)
        return 0 if result['diagnostic']['outcome'] in ('PREFLIGHT_MATCHES_SELF_ONLY_GUARDS','PREFLIGHT_GUARD_REJECTED') else 79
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
