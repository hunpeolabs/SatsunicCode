"""Stateful read-only fixtures. No host cgroups, subprocesses or provider calls."""
import ast
import errno
import importlib.util
import json
import pathlib
import stat
import types
import unittest
from contextlib import ExitStack
from unittest.mock import patch

path=pathlib.Path(__file__).parents[2]/'functions/runner/qualification-cgroup-preflight-readonly-probe.py'
spec=importlib.util.spec_from_file_location('preflight',path)
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)


class Fixture:
    def __init__(self):
        self.raw={'/proc/self/stat':'123 (owned (name)) '+' '.join(['S']+['0']*18+['999']),'/proc/self/cgroup':'0::/\n','/proc/self/mountinfo':'29 20 0:27 / /sys/fs/cgroup rw - cgroup2 cgroup rw\n','cgroup.type':'domain\n','cgroup.controllers':'cpu memory\n','cgroup.subtree_control':'\n','memory.max':'max\n','memory.swap.max':'0\n','memory.oom.group':'0\n','cgroup.procs':'123\n'}
        self.info=types.SimpleNamespace(st_dev=27,st_ino=100,st_mode=stat.S_IFDIR|0o755,st_uid=0)
        self.children=[];self.reads=[];self.subtree_reads=0;self.changing_baseline=False

    def read(self,name,limit,directory=None):
        self.reads.append(name)
        value=self.raw[name]
        if isinstance(value,Exception):raise value
        if name=='cgroup.subtree_control':
            self.subtree_reads+=1
            if self.changing_baseline and self.subtree_reads>1:return 'cpu\n'
        return value

    def scan(self,fd):
        class Entries:
            def __init__(self,items):self.items=items
            def __enter__(self):return iter(self.items)
            def __exit__(self,*_):pass
        return Entries(self.children)

    def patches(self):
        stack=ExitStack()
        for obj,key,value in [(p,'read_at',self.read),(p,'open_parent',lambda *_:100),(p.os,'getpid',lambda:123),(p.os,'fstat',lambda *_:self.info),(p.os,'close',lambda *_:None),(p.os,'scandir',self.scan),(p.os,'major',lambda *_:0),(p.os,'minor',lambda *_:27)]:
            stack.enter_context(patch.object(obj,key,side_effect=value))
        return stack

    def run(self,inject=None):
        with self.patches():
            d=p.Diagnostic()
            if inject is not None:
                original=d.step;fired=[False]
                def step(key,callback,predicate=False):
                    if key==inject and not fired[0]:
                        fired[0]=True
                        def failure():raise OSError(errno.EIO,'private-injected')
                        callback=failure
                    return original(key,callback,predicate)
                d.step=step
            return d.execute()


def state(result,key):return result['guardStates'][p.GUARDS.index(key)]


class PreflightTests(unittest.TestCase):
    def test_all_guards_happy_and_no_cgroup_write(self):
        f=Fixture();r=f.run()
        self.assertEqual(r['guardStates'],['PASS']*len(p.GUARDS))
        self.assertEqual(r['outcome'],'PREFLIGHT_MATCHES_SELF_ONLY_GUARDS')
        self.assertIsNone(r['firstFailedGuard'])
        self.assertTrue(r['emptySetupNotAttempted'])
        self.assertEqual(r['observations']['pidCountBucket'],'ONE')
        self.assertEqual(r['observations']['childCountBucket'],'ZERO')
        self.assertEqual(f.subtree_reads,2)

    def test_every_checkpoint_read_failure_is_specific_and_redacted(self):
        for key in p.GUARDS:
            with self.subTest(checkpoint=key):
                r=Fixture().run(inject=key)
                self.assertEqual(state(r,key),'IO_ERROR')
                self.assertEqual(r['firstFailedGuard'],key)
                self.assertNotIn('private',json.dumps(r))
                if r['lastVerifiedGuard'] is not None:self.assertEqual(state(r,r['lastVerifiedGuard']),'PASS')

    def test_independent_reads_continue_after_each_observable_predicate_rejection(self):
        for name,value,guard in [('/proc/self/mountinfo','29 20 0:27 / /sys/fs/cgroup ro - cgroup2 cgroup ro\n','MOUNT_WRITABLE'),('cgroup.type','threaded\n','DOMAIN_REQUIRED'),('cgroup.controllers','cpu\n','MEMORY_AVAILABLE'),('cgroup.subtree_control','memory\n','MEMORY_DISABLED'),('cgroup.procs','123\n456\n','DIRECT_PID_SINGLETON')]:
            with self.subTest(guard=guard):
                f=Fixture();f.raw[name]=value;r=f.run()
                self.assertEqual(state(r,guard),'REJECTED')
                self.assertEqual(r['firstFailedGuard'],guard)
                self.assertEqual(state(r,'CHILD_SCAN_READ'),'PASS')
                self.assertEqual(state(r,'BASELINE_RECHECK_PARSE'),'PASS')
                self.assertEqual(r['outcome'],'PREFLIGHT_GUARD_REJECTED')

    def test_pid_buckets_zero_foreign_empty_duplicate_and_malformed(self):
        for raw,own,foreign,zero,bucket in [('123\n123\n',True,False,False,'ONE'),('456\n',False,True,False,'ONE'),('',False,False,False,'EMPTY'),('0\n123\n',True,False,True,'MANY'),('123\n456\n',True,True,False,'MANY')]:
            f=Fixture();f.raw['cgroup.procs']=raw;r=f.run();o=r['observations']
            self.assertEqual((o['ownPidListed'],o['foreignPidPresent'],o['zeroPidPresent'],o['pidCountBucket']),(own,foreign,zero,bucket))
            self.assertEqual(state(r,'BASELINE_RECHECK_PARSE'),'PASS')
            if zero:self.assertEqual(state(r,'DIRECT_PID_SINGLETON'),'REJECTED')
        for raw in ['0123\n','-1\n','private\n','1 2\n']:
            f=Fixture();f.raw['cgroup.procs']=raw;r=f.run()
            self.assertEqual(state(r,'DIRECT_PID_PARSE'),'PID_INVALID')
            self.assertIsNone(r['observations']['ownPidListed'])
            self.assertEqual(r['observations']['pidCountBucket'],'UNKNOWN')

    def test_children_buckets_symlink_types_and_bounds(self):
        def entry(mode,name='private-name'):
            return types.SimpleNamespace(name=name,stat=lambda **_:types.SimpleNamespace(st_mode=mode))
        for count,bucket in [(0,'ZERO'),(1,'ONE'),(2,'MANY')]:
            f=Fixture();f.children=[entry(stat.S_IFDIR|0o755)]*count;r=f.run()
            self.assertEqual(r['observations']['childCountBucket'],bucket)
            self.assertEqual(state(r,'NO_CHILDREN'),'PASS' if not count else 'REJECTED')
            self.assertEqual(state(r,'BASELINE_RECHECK_PARSE'),'PASS')
            self.assertNotIn('private-name',json.dumps(r))
        for entries,reason in [([entry(stat.S_IFLNK)],'SCAN_SYMLINK'),([entry(stat.S_IFSOCK)],'SCAN_TYPE_INVALID'),([entry(stat.S_IFREG)]*513,'SCAN_ENTRY_OVERFLOW'),([entry(stat.S_IFREG,'x'*200)]*329,'SCAN_BYTES_OVERFLOW')]:
            f=Fixture();f.children=entries;r=f.run()
            self.assertEqual(state(r,'CHILD_SCAN_READ'),reason)
            self.assertEqual(r['observations']['childCountBucket'],'UNKNOWN')
            self.assertEqual(state(r,'BASELINE_RECHECK_PARSE'),'PASS')

    def test_read_parse_failures_keep_dependent_unknown_and_continue_safe_reads(self):
        for name,key,reason in [('cgroup.type','DOMAIN_PARSE','TYPE_INVALID'),('cgroup.controllers','CONTROLLERS_PARSE','TOKENS_INVALID'),('cgroup.subtree_control','SUBTREE_PARSE','TOKENS_INVALID'),('memory.max','MEMORY_MAX_PARSE','VALUE_INVALID'),('memory.swap.max','MEMORY_SWAP_PARSE','VALUE_INVALID'),('memory.oom.group','MEMORY_OOM_PARSE','VALUE_INVALID')]:
            f=Fixture();f.raw[name]='+private invalid';r=f.run()
            self.assertEqual(state(r,key),reason)
            self.assertEqual(state(r,'DIRECT_PID_SINGLETON'),'PASS')
            self.assertEqual(state(r,'CHILD_SCAN_READ'),'PASS')
            if name=='cgroup.subtree_control':self.assertEqual(state(r,'BASELINE_UNCHANGED'),'NOT_REACHED')
        f=Fixture();f.raw['cgroup.controllers']=PermissionError(errno.EACCES,'private');r=f.run()
        self.assertEqual(state(r,'CONTROLLERS_READ'),'PERMISSION_DENIED')
        self.assertIsNone(r['observations']['memoryAvailable'])
        self.assertEqual(state(r,'DIRECT_PID_SINGLETON'),'PASS')

    def test_unsafe_parent_and_mapping_stop_all_dependent_reads(self):
        for field,value,key in [('st_uid',1,'PARENT_OWNER'),('st_mode',stat.S_IFDIR|0o777,'PARENT_MODE'),('st_mode',stat.S_IFREG|0o644,'PARENT_TYPE'),('st_dev',99,'PARENT_DEVICE')]:
            f=Fixture();setattr(f.info,field,value)
            with f.patches():
                if field=='st_dev':
                    with patch.object(p.os,'minor',return_value=99):r=p.Diagnostic().execute()
                else:r=p.Diagnostic().execute()
            self.assertEqual(state(r,key),'REJECTED')
            self.assertNotIn('cgroup.controllers',f.reads)
            self.assertEqual(state(r,'DIRECT_PID_READ'),'NOT_REACHED')
        for member,mount in [('0::/../bad\n',None),('0::/\n',''),('0::/\n','29 20 0:27 /other /sys/fs/cgroup rw - cgroup2 cgroup rw\n')]:
            f=Fixture();f.raw['/proc/self/cgroup']=member
            if mount is not None:f.raw['/proc/self/mountinfo']=mount
            r=f.run();self.assertEqual(state(r,'PARENT_OPEN'),'NOT_REACHED');self.assertNotIn('cgroup.type',f.reads)

    def test_self_stat_parse_categories_and_independent_read_continuation(self):
        fields=' '.join(['S']+['0']*18+['999'])
        for raw,reason in [('456 (name) '+fields,'STAT_PID_INVALID'),('123 (name '+fields,'STAT_COMM_INVALID'),('123 (name) S','STAT_FIELDS_INVALID'),('123 (name) '+' '.join(['S']+['0']*18+['bad']),'STAT_STARTTIME_INVALID')]:
            f=Fixture();f.raw['/proc/self/stat']=raw;r=f.run()
            self.assertEqual(state(r,'SELF_STAT_PARSE'),reason)
            self.assertEqual(state(r,'SELF_ID_RECHECK'),'NOT_REACHED')
            self.assertEqual(state(r,'DIRECT_PID_SINGLETON'),'PASS')

    def test_baseline_race_exact_reason_without_raw_values(self):
        f=Fixture();f.changing_baseline=True;r=f.run()
        self.assertEqual(state(r,'BASELINE_UNCHANGED'),'REJECTED')
        self.assertFalse(r['observations']['baselineUnchanged'])
        self.assertNotIn('cpu',json.dumps(r))

    def test_errno_parse_reason_classes_and_deadline(self):
        for error,code in [(OSError(errno.ENOENT,'private'),'MISSING'),(OSError(errno.ENOTDIR,'private'),'NOT_DIRECTORY'),(OSError(errno.ELOOP,'private'),'SYMLINK_REJECTED'),(OSError(errno.EIO,'private'),'IO_ERROR'),(OSError(errno.EBUSY,'private'),'UNKNOWN_ERRNO'),(UnicodeError('private'),'DECODE_INVALID'),(p.ReadFailure('OVERSIZE'),'OVERSIZE'),(RuntimeError('private'),'INTERNAL_DIAGNOSTIC_ERROR')]:
            self.assertEqual(p.reason(error),code)
        f=Fixture()
        with f.patches():
            d=p.Diagnostic();d.deadline=0;r=d.execute()
        self.assertEqual(state(r,'SELF_STAT_READ'),'DEADLINE_EXCEEDED')
        self.assertEqual(r['outcome'],'READ_INCOMPLETE')
        self.assertEqual(f.reads,[])

    def test_deadline_at_every_checkpoint_prevents_callback(self):
        for target in p.GUARDS:
            with self.subTest(target=target):
                f=Fixture()
                with f.patches():
                    d=p.Diagnostic();original=d.step;blocked=[]
                    def step(key,callback,predicate=False):
                        if key==target:d.deadline=0
                        def tracked():
                            if d.deadline==0:blocked.append(key)
                            return callback()
                        return original(key,tracked,predicate)
                    d.step=step;r=d.execute()
                self.assertEqual(r['firstFailedGuard'],target)
                self.assertEqual(state(r,target),'DEADLINE_EXCEEDED')
                self.assertEqual(blocked,[])

    def test_last_verified_uses_event_order_and_lost_witness_stops_reads(self):
        d=p.Diagnostic()
        d.step('DIRECT_PID_READ',lambda:True)
        d.step('SELF_STAT_READ',lambda:True)
        d.step('PARENT_FD_RECHECK',lambda:True)
        d.step('PARENT_FD_RECHECK',lambda:False,True)
        self.assertEqual(d.finish()['lastVerifiedGuard'],'SELF_STAT_READ')
        for guard in ['PARENT_FD_RECHECK','PARENT_PATH_OPEN','PARENT_PATH_WITNESS']:
            f=Fixture()
            with f.patches():
                d=p.Diagnostic();original=d.step;hits=0
                def step(key,callback,predicate=False):
                    nonlocal hits
                    if key==guard:
                        hits+=1
                        if hits==3:
                            def fail():raise OSError(errno.EIO,'private')
                            callback=fail
                    return original(key,callback,predicate)
                d.step=step;r=d.execute()
            self.assertEqual(state(r,guard),'IO_ERROR')
            self.assertNotIn('cgroup.procs',f.reads)
            self.assertIsNone(r['observations']['parentIdentityStable'])

    def test_low_level_read_limits_and_nofollow(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            base=pathlib.Path(directory);file=base/'data';file.write_bytes(b'abcd')
            self.assertEqual(p.read_at(str(file),4),'abcd')
            with self.assertRaises(p.ReadFailure) as failure:p.read_at(str(file),3)
            self.assertEqual(failure.exception.state,'OVERSIZE')
            file.write_bytes(bytes([255]))
            with self.assertRaises(UnicodeError):p.read_at(str(file),4)
            link=base/'link';link.symlink_to(file)
            with self.assertRaises(OSError):p.read_at(str(link),4)

    def test_root_context_nonce_and_exclusive_output(self):
        import tempfile
        with patch.object(p.sys,'platform','other'):self.assertEqual(p.root_guard(),77)
        with patch.object(p.sys,'platform','linux'),patch.object(p.os,'getresuid',return_value=(1,1,1),create=True):self.assertEqual(p.root_guard(),77)
        with patch.object(p.sys,'platform','linux'),patch.object(p.os,'getresuid',return_value=(0,0,0),create=True),patch.object(p.os,'getuid',return_value=0),patch.object(p.os,'geteuid',return_value=0),patch.dict(p.os.environ,{'TOKEN':'private'},clear=True):self.assertEqual(p.root_guard(),78)
        with patch.object(p,'root_guard',return_value=0),patch.object(p.sys,'argv',['probe','bad']),patch.object(p,'run') as run:
            self.assertEqual(p.main(),78);run.assert_not_called()
        with tempfile.TemporaryDirectory() as directory:
            base=pathlib.Path(directory);base.chmod(0o700)
            actual_fstat=p.os.fstat
            def root_info(fd):
                info=actual_fstat(fd)
                return types.SimpleNamespace(st_uid=0,st_mode=info.st_mode)
            result=Fixture().run()
            with patch.object(p,'ROOT',directory),patch.object(p.os,'fstat',side_effect=root_info),patch.object(p.os,'getresuid',return_value=(0,0,0),create=True),patch.object(p.Diagnostic,'execute',return_value=result):
                self.assertEqual(p.run('90e16c42-780a-4f70-bdb5-5d81242bc1be'),0)
                with self.assertRaises(FileExistsError):p.run('90e16c42-780a-4f70-bdb5-5d81242bc1be')
            self.assertEqual({f.name for f in base.iterdir()},{'job-claimed','cgroup-preflight-readonly.json'})
            for file in base.iterdir():self.assertEqual(stat.S_IMODE(file.stat().st_mode),0o600)
            output=(base/'cgroup-preflight-readonly.json').read_bytes()
            self.assertLessEqual(len(output),4096)
            self.assertNotIn(b'private',output)

    def test_mapping_and_parse_rejection_categories(self):
        mount='29 20 0:27 / /sys/fs/cgroup rw - cgroup2 cgroup rw\n'
        self.assertEqual(p.resolve_contract('0::/owned\n',mount)[0],['owned'])
        self.assertEqual(p.resolve_contract('0::/owned/sub\n',mount.replace('0:27 / ','0:27 /owned '))[0],['sub'])
        cases=[('0::/\n0::/\n',mount,'MEMBERSHIP_INVALID'),('0::/../bad\n',mount,'PATH_INVALID'),('0::/\n',mount+mount,'MOUNT_AMBIGUOUS'),('0::/\n','','MOUNT_MISSING'),('0::/\n','malformed','MOUNT_INVALID'),('0::/\n',mount.replace('cgroup2','tmpfs'),'MOUNT_INVALID'),('0::/\n',mount.replace('0:27','bad'),'MOUNT_INVALID'),('0::/\n',mount.replace('/sys/fs/cgroup','/sys/fs/cgroup\\999'),'ESCAPE_INVALID'),('0::/\n',mount.replace('0:27 / ','0:27 /foreign '),'MAPPING_UNRESOLVED')]
        for member,mounts,code in cases:
            with self.subTest(code=code):
                with self.assertRaises(ValueError) as error:p.resolve_contract(member,mounts)
                self.assertEqual(p.reason(error.exception),code)
        for raw in ['cpu cpu','+memory','x '*129]:
            with self.assertRaises(p.DiagnosticFailure):p.parse_tokens(raw)
        for raw in ['-1','1 2','maxx','0\n\n']:
            with self.assertRaises(p.DiagnosticFailure):p.parse_value(raw)

    def test_own_identity_change_is_attributed_and_other_reads_continue(self):
        f=Fixture();original=f.read;reads=0
        def read(name,limit,directory=None):
            nonlocal reads
            value=original(name,limit,directory)
            if name=='/proc/self/stat':
                reads+=1
                if reads==2:value=value[:-3]+'998'
            return value
        f.read=read;r=f.run()
        self.assertEqual(r['firstFailedGuard'],'SELF_ID_RECHECK')
        self.assertFalse(r['observations']['ownIdentityStable'])
        self.assertEqual(state(r,'BASELINE_RECHECK_PARSE'),'PASS')

    def test_max_output_and_source_mutation_allowlist(self):
        r=Fixture().run()
        longest=max(p.REASONS,key=len)
        r['guardStates']=[longest]*len(p.GUARDS)
        raw=json.dumps({'format':'feedcode-cgroup-preflight-readonly-result-v1','nonce':'90e16c42-780a-4f70-bdb5-5d81242bc1be','uids':[0,0,0],'linux':True,'diagnostic':r},separators=(',',':'))
        self.assertLessEqual(len(raw),4096)
        tree=ast.parse(path.read_text())
        calls=[n for n in ast.walk(tree) if isinstance(n,ast.Call)]
        forbidden={'mkdir','rmdir','kill','fork','execv','system','chmod','chown','setns','unshare'}
        self.assertFalse(any(isinstance(n.func,ast.Attribute) and n.func.attr in forbidden for n in calls))
        writes=[n for n in calls if isinstance(n.func,ast.Attribute) and n.func.attr=='write']
        self.assertEqual(len(writes),1)
        self.assertNotIn('write_at(',path.read_text())
        self.assertNotIn('import subprocess',path.read_text())


if __name__=='__main__':unittest.main()
