"""Fixed disposable-VM management and EMPTY learner diagnostic. No learner workload."""
import select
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


_IO_DEADLINE = None


def io_call(fn, *args, **kwargs):
    if _IO_DEADLINE is not None and time.monotonic() >= _IO_DEADLINE:
        raise Failure('DEADLINE')
    return fn(*args, **kwargs)


def fd_mount_id(fd):
    raw=read_at('/proc/self/fdinfo/'+str(fd),4096)
    values=[line.split(':',1)[1].strip() for line in raw.splitlines() if line.startswith('mnt_id:')]
    need(len(values)==1 and values[0].isdigit(),'MOUNT_IDENTITY')
    return values[0]


def read_at(path, limit, directory=None):
    fd = io_call(os.open,path, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=directory)
    try:
        if not stat.S_ISREG(io_call(os.fstat,fd).st_mode):
            raise ReadFailure('NOT_REGULAR')
        chunks, size = [], 0
        while size <= limit:
            raw = io_call(os.read,fd, min(4096, limit + 1 - size))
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


def open_parent(parts, device, mount_id=None):
    fd=io_call(os.open,'/',os.O_RDONLY|os.O_DIRECTORY|os.O_CLOEXEC|os.O_NOFOLLOW)
    try:
        root=io_call(os.fstat,fd)
        need(stat.S_ISDIR(root.st_mode) and root.st_uid==0 and not root.st_mode&0o022,'GROUP_IDENTITY')
        for depth,component in enumerate(['sys','fs','cgroup']+parts):
            entry=io_call(os.stat,component,dir_fd=fd,follow_symlinks=False)
            need(stat.S_ISDIR(entry.st_mode) and entry.st_uid==0 and not entry.st_mode&0o022,'GROUP_IDENTITY')
            new=io_call(os.open,component,os.O_RDONLY|os.O_DIRECTORY|os.O_CLOEXEC|os.O_NOFOLLOW,dir_fd=fd)
            os.close(fd);fd=new
            info=io_call(os.fstat,fd)
            need((info.st_dev,info.st_ino)==(entry.st_dev,entry.st_ino) and stat.S_ISDIR(info.st_mode) and info.st_uid==0 and not info.st_mode&0o022,'GROUP_IDENTITY')
            if depth>=2:
                need(f'{os.major(info.st_dev)}:{os.minor(info.st_dev)}'==device,'GROUP_DEVICE')
                need(mount_id is not None and fd_mount_id(fd)==mount_id,'MOUNT_IDENTITY')
        result=fd;fd=None;return result
    finally:
        if fd is not None:os.close(fd)


class Failure(Exception):
    def __init__(self, code):
        self.code=code


def need(condition, code='GUARD_REJECTED'):
    if not condition:
        raise Failure(code)


def parse_tokens(raw):
    values=raw.split()
    need(len(values)<=128 and len(set(values))==len(values) and all(re.fullmatch(r'[a-z][a-z0-9_]*',v) for v in values),'TOKENS_INVALID')
    return frozenset(values)


def parse_members(raw):
    values=raw.splitlines()
    need(len(values)<=32,'MEMBER_BOUND')
    need(len(values)==len(set(values)),'PID_DUPLICATE')
    need(all(re.fullmatch(r'[1-9][0-9]{0,19}',v) for v in values),'PID_INVALID')
    result=set(int(v) for v in values)
    need(len(result)<=32,'MEMBER_BOUND')
    return result


def parse_start(raw,pid):
    left,right=raw.find('('),raw.rfind(')')
    need(left>0 and raw[:left].strip()==str(pid) and right>left,'TASK_ID_INVALID')
    fields=raw[right+1:].split()
    need(len(fields)>=20 and fields[19].isdigit(),'TASK_ID_INVALID')
    return int(fields[19])


def group_children(fd):
    count=size=0;result=set()
    with io_call(os.scandir,fd) as entries:
        while True:
            try:item=io_call(next,entries)
            except StopIteration:break
            count+=1;size+=len(os.fsencode(item.name))
            need(count<=512 and size<=65536,'DIRECTORY_BOUND')
            mode=io_call(item.stat,follow_symlinks=False).st_mode
            need(stat.S_ISDIR(mode) or stat.S_ISREG(mode),'DIRECTORY_TYPE')
            if stat.S_ISDIR(mode):result.add(item.name)
    return result


def write_relative(fd,name,value):
    output=io_call(os.open,name,os.O_WRONLY|os.O_NOFOLLOW|os.O_CLOEXEC,dir_fd=fd)
    try:
        need(stat.S_ISREG(io_call(os.fstat,output).st_mode),'WRITE_TYPE')
        raw=value.encode('ascii')
        need(io_call(os.write,output,raw)==len(raw),'SHORT_WRITE')
    finally:os.close(output)


class Experiment:
    def __init__(self,nonce,started=None):
        global _IO_DEADLINE
        self.nonce=nonce;self.started=time.monotonic() if started is None else started;self.deadline=self.started+2
        _IO_DEADLINE=self.deadline
        self.parent=None;self.parts=self.device=self.mount_id=self.parent_id=None
        self.groups={};self.tasks={};self.baseline=None;self.limits={};self.stage='GUARDED'
        self.pending=False;self.mutated=False;self.enabled=False;self.creation_uncertain=False
        self.operations={name:dict(attempted=False,acknowledged=False,verified=False,uncertain=False) for name in ('CREATE_MANAGEMENT','SELF_IN_MANAGEMENT','MIGRATING_MANAGEMENT','ENABLE_MEMORY','CREATE_LEARNER','MEMORY_MAX','MEMORY_SWAP','OOM_GROUP','REMOVE_LEARNER','DISABLE_MEMORY')}
        self.management='feedcode-management-'+uuid.UUID(nonce).hex
        self.learner='feedcode-learner-'+uuid.UUID(nonce).hex
        self.r=dict(stage='GUARDED',outcome='GUARD_BLOCKED',failure='NONE',firstFailedStage=None,lastVerifiedStage=None,
                    snapshotCount=0,parentEmptyCheckCount=0,parentDirectReadCount=0,learnerEmptyCheckCount=0,migrationAttempts=0,
                    movedCount=0,moveAcknowledgedCount=0,sourceWitnessesChecked=False,atomicSourceGuarantee=False,originalTopologyRestored=False,
                    managementRestoration='NOT_ATTEMPTED_DISPOSABLE_STOP',ownershipAttested='NOT_VERIFIED',
                    commandServiceSurvival='NOT_VERIFIED_BY_GUEST',managementCreated=False,selfMoved=False,
                    memoryAttempted=False,memoryVerified=False,learnerCreated=False,emptyConfigObserved=False,
                    learnerRemoved=False,controllerRestoration='NOT_ADDED',mutationUncertain=False,baselineHash=None,phasesMs={})

    def check(self):
        need(time.monotonic()<self.deadline,'DEADLINE')

    def read(self,fd,name,limit=4096):
        self.check();return read_at(name,limit,fd)

    def info(self,fd):
        self.check();i=io_call(os.fstat,fd)
        need(stat.S_ISDIR(i.st_mode) and i.st_uid==0 and not i.st_mode&0o022,'GROUP_IDENTITY')
        need(f'{os.major(i.st_dev)}:{os.minor(i.st_dev)}'==self.device,'GROUP_DEVICE')
        return i.st_dev,i.st_ino

    def fd_mount(self,fd):
        self.check();raw=read_at('/proc/self/fdinfo/'+str(fd),4096)
        ids=[line.split(':',1)[1].strip() for line in raw.splitlines() if line.startswith('mnt_id:')]
        need(len(ids)==1 and ids[0].isdigit() and ids[0]==self.mount_id,'MOUNT_IDENTITY')

    def parent_check(self):
        self.check();need(self.info(self.parent)==self.parent_id,'PARENT_CHANGED');self.fd_mount(self.parent)
        fresh=open_parent(self.parts,self.device,self.mount_id)
        try:need(self.info(fresh)==self.parent_id,'PARENT_CHANGED');self.fd_mount(fresh)
        finally:os.close(fresh)

    def witness(self,name):
        self.parent_check();fd,identity=self.groups[name]
        need(self.info(fd)==identity,'CHILD_CHANGED');self.fd_mount(fd)
        i=io_call(os.stat,name,dir_fd=self.parent,follow_symlinks=False)
        need((i.st_dev,i.st_ino)==identity and stat.S_ISDIR(i.st_mode) and i.st_uid==0 and not i.st_mode&0o022,'CHILD_CHANGED')
        return fd

    def state(self,names,enabled):
        self.parent_check();self.check();need(group_children(self.parent)==names,'CHILD_SET_CHANGED')
        need(parse_tokens(self.read(self.parent,'cgroup.subtree_control'))==self.baseline|({'memory'} if enabled else set()),'CONTROLLERS_CHANGED')
        for name,value in self.limits.items():need(self.read(self.parent,name,256)==value,'PARENT_LIMIT_CHANGED')

    def snapshot(self):
        self.parent_check();need(self.r['snapshotCount']<3 and self.r['parentDirectReadCount']<11,'BOUND_REACHED')
        self.r['snapshotCount']+=1;self.r['parentDirectReadCount']+=1
        return parse_members(self.read(self.parent,'cgroup.procs',8192))

    def empty_parent(self):
        self.parent_check();need(self.r['parentEmptyCheckCount']<8 and self.r['parentDirectReadCount']<11,'BOUND_REACHED')
        self.r['parentEmptyCheckCount']+=1;self.r['parentDirectReadCount']+=1
        # One byte is enough; never parse or adopt a PID from this check.
        self.check();fd=io_call(os.open,'cgroup.procs',os.O_RDONLY|os.O_NOFOLLOW|os.O_CLOEXEC,dir_fd=self.parent)
        try:need(stat.S_ISREG(io_call(os.fstat,fd).st_mode),'READ_TYPE');need(io_call(os.read,fd,1)==b'','PARENT_NONEMPTY')
        finally:os.close(fd)

    def empty_learner(self):
        fd=self.witness(self.learner);need(self.r['learnerEmptyCheckCount']<8,'BOUND_REACHED')
        self.r['learnerEmptyCheckCount']+=1
        need(self.read(fd,'cgroup.procs',8192).strip()=='','LEARNER_NONEMPTY')
        self.check();need(not group_children(fd),'LEARNER_CHILDREN')

    def action(self,stage,fn):
        self.check()
        if stage in ('SELF_IN_MANAGEMENT','MIGRATING_MANAGEMENT'):
            need(self.r['migrationAttempts']<32,'BOUND_REACHED');self.r['migrationAttempts']+=1
        self.stage=stage;self.pending=True;self.mutated=True;start=time.monotonic()
        self.operations[stage].update(attempted=True,acknowledged=False,verified=False,uncertain=True)
        if stage=='ENABLE_MEMORY':self.r['memoryAttempted']=True
        fn();self.r['phasesMs'][stage]=self.r['phasesMs'].get(stage,0)+max(0,(time.monotonic()-start)*1000)
        self.operations[stage]['acknowledged']=True
        if stage in ('SELF_IN_MANAGEMENT','MIGRATING_MANAGEMENT'):self.r['moveAcknowledgedCount']+=1

    def verified(self,stage):
        self.pending=False
        self.operations[stage].update(verified=True,uncertain=False)
        self.r['lastVerifiedStage']=stage

    def create(self,name):
        self.parent_check();self.action('CREATE_MANAGEMENT' if name==self.management else 'CREATE_LEARNER',lambda:io_call(os.mkdir,name,0o755,dir_fd=self.parent))
        self.pending=True;self.creation_uncertain=True
        fd=io_call(os.open,name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW|os.O_CLOEXEC,dir_fd=self.parent)
        try:
            identity=self.info(fd);self.groups[name]=(fd,identity);self.witness(name)
            need(not group_children(fd),'CHILD_NOT_EMPTY')
        except Exception:
            if name not in self.groups:os.close(fd)
            raise
        if name==self.management:
            events=self.read(fd,'cgroup.events',4096).splitlines()
            populated=[line.split() for line in events if line.startswith('populated ')]
            need(len(populated)==1 and populated[0]==['populated','0'],'CHILD_NOT_EMPTY')
        self.creation_uncertain=False;self.pending=False
        self.verified('CREATE_MANAGEMENT' if name==self.management else 'CREATE_LEARNER')
        return fd

    def alive(self,pidfd):
        self.check();poll=select.poll();poll.register(pidfd,select.POLLIN|select.POLLHUP|select.POLLERR)
        need(not io_call(poll.poll,0),'TASK_EXITED')

    def capture(self,pid):
        self.check();need(pid not in self.tasks and len(self.tasks)<32,'TASK_BOUND')
        proc=io_call(os.open,'/proc/'+str(pid),os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW|os.O_CLOEXEC)
        pidfd=None
        try:
            start=parse_start(self.read(proc,'stat',8192),pid)
            need(hasattr(os,'pidfd_open'),'PIDFD_UNAVAILABLE');pidfd=io_call(os.pidfd_open,pid,0);self.alive(pidfd)
            need(parse_start(self.read(proc,'stat',8192),pid)==start,'TASK_REUSED')
            self.tasks[pid]=(proc,pidfd,start)
            self.task_check(pid,self.parts)
        except Exception:
            if pid not in self.tasks:
                os.close(proc)
                if pidfd is not None:os.close(pidfd)
            raise

    def task_check(self,pid,expected):
        self.parent_check();proc,pidfd,start=self.tasks[pid];self.alive(pidfd)
        need(parse_start(self.read(proc,'stat',8192),pid)==start,'TASK_REUSED')
        # Proc stat bytes (including comm) are used only transiently; no names retained.
        member=self.read(proc,'cgroup',4096);self.check();mounts=read_at('/proc/self/mountinfo',131072)
        parts,device,_,_=resolve_contract(member,mounts)
        need(device==self.device and parts==expected,'TASK_SOURCE_CHANGED');self.r['sourceWitnessesChecked']=True

    def move(self,pid,own=False):
        self.state({self.management},False);fd=self.witness(self.management);self.task_check(pid,self.parts)
        need(self.r['migrationAttempts']<32,'BOUND_REACHED')
        self.action('SELF_IN_MANAGEMENT' if own else 'MIGRATING_MANAGEMENT',lambda:write_relative(fd,'cgroup.procs','0' if own else str(pid)))
        self.pending=True;self.task_check(pid,self.parts+[self.management]);self.pending=False
        self.r['movedCount']+=1;self.verified('SELF_IN_MANAGEMENT' if own else 'MIGRATING_MANAGEMENT')
        if own:self.r['selfMoved']=True

    def initialize(self):
        self.check();member=read_at('/proc/self/cgroup',4096);mounts=read_at('/proc/self/mountinfo',131072)
        self.parts,self.device,ro,_=resolve_contract(member,mounts);need(not ro,'MOUNT_READONLY')
        selected=[line.split() for line in mounts.splitlines() if len(line.split())>6 and unescape(line.split()[4])==MOUNT]
        need(len(selected)==1 and selected[0][0].isdigit(),'MOUNT_IDENTITY');self.mount_id=selected[0][0]
        self.parent=open_parent(self.parts,self.device,self.mount_id);self.parent_id=self.info(self.parent);self.fd_mount(self.parent)
        need(self.read(self.parent,'cgroup.type',256).strip()=='domain','DOMAIN_REQUIRED')
        need('memory' in parse_tokens(self.read(self.parent,'cgroup.controllers')),'MEMORY_UNAVAILABLE')
        self.baseline=parse_tokens(self.read(self.parent,'cgroup.subtree_control'));need('memory' not in self.baseline,'MEMORY_ALREADY_ENABLED')
        self.r['baselineHash']=hashlib.sha256(' '.join(sorted(self.baseline)).encode('ascii')).hexdigest()
        for name in ('memory.max','memory.swap.max','memory.oom.group','cpu.max','cpuset.cpus.effective','cpuset.mems.effective','pids.max'):
            try:value=self.read(self.parent,name,256)
            except FileNotFoundError:
                need(name not in ('memory.max','memory.swap.max','memory.oom.group'),'LIMIT_UNAVAILABLE');continue
            if name.startswith('memory.') or name=='pids.max':need(re.fullmatch(r'(max|[0-9]+)\n?',value) is not None,'LIMIT_INVALID')
            self.limits[name]=value
        self.state(set(),False);members=self.snapshot();need(io_call(os.getpid,) in members,'SELF_NOT_LISTED')
        # Check FD budget before movement; no runtime helper/dependency installation.
        import resource
        need(io_call(resource.getrlimit,resource.RLIMIT_NOFILE)[0]>=128,'FD_CAPACITY')
        for pid in sorted(members):self.capture(pid)
        return members

    def execute(self):
        try:
            members=self.initialize();self.create(self.management);self.r['managementCreated']=True
            self.move(io_call(os.getpid,),True)
            for pid in sorted(members-{io_call(os.getpid,)}):self.move(pid)
            while True:
                self.stage='DRAIN_CHECK';members=self.snapshot()
                if not members:break
                need(self.r['snapshotCount']<3,'BOUND_REACHED')
                for pid in sorted(members):
                    need(pid not in self.tasks,'TASK_SOURCE_CHANGED');self.capture(pid);self.move(pid)
            self.stage='PARENT_EMPTY';self.state({self.management},False)
            for pid in self.tasks:self.task_check(pid,self.parts+[self.management])
            self.empty_parent()  # E1
            self.action('ENABLE_MEMORY',lambda:write_relative(self.parent,'cgroup.subtree_control','+memory'))
            self.pending=True;self.state({self.management},True);self.empty_parent();self.enabled=True;self.r['memoryVerified']=True;self.pending=False;self.verified('ENABLE_MEMORY')  # E2
            self.empty_parent();self.state({self.management},True)  # E3
            fd=self.create(self.learner);self.r['learnerCreated']=True;self.empty_learner()
            for name,value,operation in (('memory.max','536870912','MEMORY_MAX'),('memory.swap.max','0','MEMORY_SWAP'),('memory.oom.group','1','OOM_GROUP')):
                self.empty_parent();self.state({self.management,self.learner},True);self.task_check(io_call(os.getpid,),self.parts+[self.management]);self.empty_learner()  # E4..E6
                self.action(operation,lambda n=name,v=value:write_relative(fd,n,v))
                need(self.read(fd,name,256).strip()==value,'LIMIT_READBACK');self.verified(operation)
            self.empty_learner();self.r['emptyConfigObserved']=True;self.r['outcome']='EMPTY_GROUP_CONFIG_OBSERVED'
        except Exception as error:
            self.r['firstFailedStage']=self.stage
            code=error.code if isinstance(error,Failure) else 'OS_ERROR' if isinstance(error,OSError) else 'INVALID_METADATA' if isinstance(error,(ReadFailure,ValueError,UnicodeError)) else 'INTERNAL_ERROR'
            self.r['failure']=code
            self.r['outcome']='BOUND_REACHED' if code in ('BOUND_REACHED','DEADLINE','MEMBER_BOUND','TASK_BOUND') else 'FAILED_KNOWN' if self.mutated else 'GUARD_BLOCKED'
        finally:
            try:
                if self.pending or self.creation_uncertain:raise Failure('UNCERTAIN')
                if self.learner in self.groups:
                    self.stage='CLEANUP_LEARNER';self.empty_parent();self.state({self.management,self.learner},True);self.empty_learner()  # E7
                    self.witness(self.learner);self.action('REMOVE_LEARNER',lambda:io_call(os.rmdir,self.learner,dir_fd=self.parent));self.pending=True
                    try:io_call(os.stat,self.learner,dir_fd=self.parent,follow_symlinks=False)
                    except FileNotFoundError:pass
                    else:raise Failure('UNCERTAIN')
                    self.pending=False;os.close(self.groups.pop(self.learner)[0]);self.r['learnerRemoved']=True;self.verified('REMOVE_LEARNER')
                if self.enabled:
                    self.stage='CLEANUP_CONTROLLER';self.empty_parent();self.state({self.management},True);self.task_check(io_call(os.getpid,),self.parts+[self.management])  # E8
                    self.action('DISABLE_MEMORY',lambda:write_relative(self.parent,'cgroup.subtree_control','-memory'));self.pending=True
                    self.state({self.management},False);self.pending=False;self.enabled=False;self.r['controllerRestoration']='RESTORED';self.verified('DISABLE_MEMORY')
            except Exception:
                if self.pending or self.creation_uncertain:self.r.update(mutationUncertain=True,outcome='MUTATION_UNCERTAIN')
                if self.r['memoryAttempted']:self.r['controllerRestoration']='UNCERTAIN' if self.pending else 'LEFT_FOR_VM_STOP'
                if self.r['firstFailedStage'] is None:self.r['firstFailedStage']=self.stage
                if self.r['failure']=='NONE':self.r['failure']='CLEANUP_UNCONFIRMED'
            if self.pending:self.r.update(mutationUncertain=True,outcome='MUTATION_UNCERTAIN')
            if self.r['memoryAttempted'] and self.r['controllerRestoration']=='NOT_ADDED':self.r['controllerRestoration']='UNCERTAIN'
            for proc,pidfd,_ in self.tasks.values():os.close(proc);os.close(pidfd)
            for fd,_ in self.groups.values():os.close(fd)
            if self.parent is not None:os.close(self.parent)
        self.r['stage']=self.stage;self.r['operations']=self.operations;elapsed=max(0,(time.monotonic()-self.started)*1000)
        self.r.update(durationMs=elapsed,durationSeconds=elapsed/1000)
        return self.r


def root_guard():
    if sys.platform != 'linux' or io_call(os.getresuid,) != (0, 0, 0) or io_call(os.getuid,) != 0 or io_call(os.geteuid,) != 0:
        return 77
    if any(value and (any(marker in key.upper() for marker in ('TOKEN', 'SECRET', 'PASSWORD', 'CREDENTIAL')) or
                     key.upper().endswith('API_KEY') or key.upper() == 'SSH_AUTH_SOCK') for key, value in os.environ.items()):
        return 78
    return 0


def run(nonce,started=None):
    global _IO_DEADLINE
    started=time.monotonic() if started is None else started
    _IO_DEADLINE=started+2
    fd=io_call(os.open,ROOT,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW|os.O_CLOEXEC)
    try:
        info=io_call(os.fstat,fd)
        if info.st_uid!=0 or stat.S_IMODE(info.st_mode)!=0o700:
            return 78
        marker=io_call(os.open,'job-claimed',os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW|os.O_CLOEXEC,0o600,dir_fd=fd)
        os.close(marker)
        result=dict(format='feedcode-cgroup-management-empty-result-v1',nonce=nonce,uids=list(io_call(os.getresuid,)),linux=True,experiment=Experiment(nonce,started).execute())
        raw=json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode('ascii')
        if len(raw)>4096:
            return 79
        output=io_call(os.open,'cgroup-management-empty.json',os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW|os.O_CLOEXEC,0o600,dir_fd=fd)
        try:
            io_call(os.fchmod,output,0o600)
            if io_call(os.write,output,raw)!=len(raw):
                return 79
        finally:
            os.close(output)
        return 0 if result['experiment']['emptyConfigObserved'] and not result['experiment']['mutationUncertain'] else 79
    finally:
        os.close(fd)


def main():
    global _IO_DEADLINE
    started=time.monotonic();_IO_DEADLINE=started+2
    try:
        guard=root_guard()
        if guard:return guard
        if len(sys.argv)!=2:return 78
        nonce=sys.argv[1]
        try:
            if str(uuid.UUID(nonce))!=nonce:return 78
        except (ValueError,AttributeError):return 78
        return run(nonce,started)
    except Exception:return 79


if __name__=='__main__':
    sys.exit(main())
