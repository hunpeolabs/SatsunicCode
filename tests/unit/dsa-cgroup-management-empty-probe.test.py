"""Synthetic guest only. Never moves/signals host processes or mutates host cgroups."""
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

path=pathlib.Path(__file__).parents[2]/'functions/runner/qualification-cgroup-management-empty-probe.py'
spec=importlib.util.spec_from_file_location('management_probe',path);p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
NONCE='90e16c42-780a-4f70-bdb5-5d81242bc1be';M='feedcode-management-'+NONCE.replace('-','');L='feedcode-learner-'+NONCE.replace('-','')


class Guest:
    def __init__(self,fail=None,after=False):
        self.locations={123:[],456:[]};self.starts={123:999,456:888};self.groups={};self.enabled=set();self.log=[];self.reads=[]
        self.fail=fail;self.after=after;self.fired=False;self.dead=set();self.foreign_child=False;self.change_limits=False;self.fd_bad=False;self.spawner=None
        self.limit={'memory.max':'2147483648\n','memory.swap.max':'max\n','memory.oom.group':'0\n','cpu.max':'100000 100000\n','cpuset.cpus.effective':'0\n','cpuset.mems.effective':'0\n','pids.max':'max\n'}

    def event(self,name,fn):
        self.log.append(name);failure=self.fail==name and not self.fired
        if failure:
            self.fired=True
            if not self.after:raise OSError(errno.EPERM,'private-fault')
        fn()
        if failure:raise OSError(errno.EIO,'private-uncertain')

    def read(self,name,limit,directory=None):
        self.reads.append((directory,name,limit))
        if name.startswith('/proc/self/fdinfo/'):
            return 'mnt_id: '+('99' if self.fd_bad else '29')+'\n'
        if name=='/proc/self/cgroup':return '0::/'+ '/'.join(self.locations[123])+'\n'
        if name=='/proc/self/mountinfo':return '29 20 0:27 / /sys/fs/cgroup rw - cgroup2 cgroup rw\n'
        if directory and directory>=1000:
            pid=directory-1000
            if name=='stat':return str(pid)+' (private-name) '+' '.join(['S']+['0']*18+[str(self.starts[pid])])
            if name=='cgroup':return '0::/'+'/'.join(self.locations[pid])+'\n'
            raise AssertionError('unexpected proc read')
        if name=='cgroup.type':return 'domain\n'
        if name=='cgroup.controllers':return 'cpu memory\n'
        if name=='cgroup.subtree_control':return ' '.join(sorted(self.enabled))
        if name=='cgroup.events':return 'populated 0\nfrozen 0\n'
        if name=='cgroup.procs':
            target=[] if directory==100 else [L] if directory==102 else [M]
            if self.spawner and directory==100:self.spawner(self)
            return ''.join(str(pid)+'\n' for pid,where in self.locations.items() if where==target)
        if directory==100:return ('changed\n' if self.change_limits and name=='memory.max' else self.limit[name])
        return self.groups[L].get(name,'0')+'\n'

    def open(self,name,flags,dir_fd=None):
        if name.startswith('/proc/'):
            assert flags&p.os.O_NOFOLLOW;return 1000+int(name.split('/')[-1])
        if name=='cgroup.procs':assert dir_fd==100;return 301
        assert dir_fd==100 and flags&p.os.O_NOFOLLOW
        return 101 if name==M else 102

    def fstat(self,fd):
        if fd==301:return types.SimpleNamespace(st_mode=stat.S_IFREG|0o644)
        return types.SimpleNamespace(st_mode=stat.S_IFDIR|0o755,st_uid=0,st_dev=27,st_ino=fd)

    def info(self,name,dir_fd,follow_symlinks):
        assert dir_fd==100 and not follow_symlinks
        if name not in self.groups:raise FileNotFoundError(errno.ENOENT,'private')
        return self.fstat(101 if name==M else 102)

    def mkdir(self,name,mode,dir_fd):
        assert mode==0o755 and dir_fd==100
        def create():
            if name in self.groups:raise FileExistsError()
            self.groups[name]={}
        self.event('CREATE_M' if name==M else 'CREATE_L',create)

    def rmdir(self,name,dir_fd):
        assert name==L and dir_fd==100
        self.event('REMOVE_L',lambda:self.groups.pop(name))

    def children(self,fd):
        return set(self.groups)|({'foreign'} if self.foreign_child else set()) if fd==100 else set()

    def write(self,fd,name,value):
        if name=='cgroup.procs':
            assert fd==101
            pid=123 if value=='0' else int(value)
            assert self.locations[pid]==[], 'never import from a different cgroup'
            self.event('MOVE_'+str(pid),lambda:self.locations.__setitem__(pid,[M]))
        elif name=='cgroup.subtree_control':
            assert fd==100 and value in ('+memory','-memory')
            assert all(where!=[] for where in self.locations.values())
            self.event('ENABLE' if value[0]=='+' else 'DISABLE',lambda:self.enabled.add('memory') if value[0]=='+' else self.enabled.remove('memory'))
        else:
            assert fd==102 and name in ('memory.max','memory.swap.max','memory.oom.group')
            self.event('WRITE_'+name,lambda:self.groups[L].__setitem__(name,value))

    def patches(self):
        stack=ExitStack();guest=self
        class Poll:
            def register(self,fd,_):self.fd=fd
            def poll(self,timeout):
                assert timeout==0
                return [(self.fd,1)] if self.fd-2000 in guest.dead else []
        for obj,key,value in [(p,'read_at',self.read),(p,'open_parent',lambda *_:100),(p,'group_children',self.children),(p,'write_relative',self.write),(p.os,'open',self.open),(p.os,'close',lambda *_:None),(p.os,'fstat',self.fstat),(p.os,'stat',self.info),(p.os,'mkdir',self.mkdir),(p.os,'rmdir',self.rmdir),(p.os,'getpid',lambda:123),(p.os,'major',lambda *_:0),(p.os,'minor',lambda *_:27),(p.os,'pidfd_open',lambda pid,_:2000+pid),(p.os,'read',lambda fd,size:b'x' if any(where==[] for where in self.locations.values()) else b''),(p.select,'poll',Poll)]:
            stack.enter_context(patch.object(obj,key,side_effect=value,create=True))
        return stack

    def run(self,hook=None):
        with self.patches():
            e=p.Experiment(NONCE)
            if hook:hook(e)
            return e.execute()


class ManagementTests(unittest.TestCase):
    def setUp(self):p._IO_DEADLINE=None

    def test_happy_one_way_management_empty512_stop_disposal(self):
        f=Guest();r=f.run()
        self.assertTrue(r['emptyConfigObserved']);self.assertFalse(r['mutationUncertain'])
        self.assertEqual(r['outcome'],'EMPTY_GROUP_CONFIG_OBSERVED')
        self.assertEqual(f.log,['CREATE_M','MOVE_123','MOVE_456','ENABLE','CREATE_L','WRITE_memory.max','WRITE_memory.swap.max','WRITE_memory.oom.group','REMOVE_L','DISABLE'])
        self.assertEqual(r['snapshotCount'],2);self.assertEqual(r['parentEmptyCheckCount'],8);self.assertEqual(r['parentDirectReadCount'],10);self.assertEqual(r['learnerEmptyCheckCount'],6)
        self.assertEqual(r['migrationAttempts'],2);self.assertEqual(r['movedCount'],2);self.assertEqual(r['controllerRestoration'],'RESTORED')
        self.assertEqual(f.locations,{123:[M],456:[M]});self.assertEqual(set(f.groups),{M})
        self.assertFalse(r['atomicSourceGuarantee']);self.assertFalse(r['originalTopologyRestored'])
        self.assertNotIn('private',json.dumps(r));self.assertLess(len(json.dumps(r)),4096)

    def test_every_mutation_pre_and_post_syscall_failure_no_retry_or_reverse_move(self):
        for name in ['CREATE_M','MOVE_123','MOVE_456','ENABLE','CREATE_L','WRITE_memory.max','WRITE_memory.swap.max','WRITE_memory.oom.group','REMOVE_L','DISABLE']:
            for after in (False,True):
                with self.subTest(name=name,after=after):
                    f=Guest(name,after);r=f.run()
                    self.assertEqual(r['outcome'],'MUTATION_UNCERTAIN');self.assertEqual(f.log[-1],name);self.assertEqual(f.log.count(name),1)
                    self.assertNotIn('private',json.dumps(r));self.assertLessEqual(r['migrationAttempts'],32)

    def test_each_emptiness_slot_nonempty_stops_no_pid_adoption(self):
        for slot in range(1,9):
            f=Guest()
            def hook(e):
                original=e.empty_parent
                def check():
                    if e.r['parentEmptyCheckCount']==slot-1:
                        f.locations[999]=[]
                    return original()
                e.empty_parent=check
            r=f.run(hook)
            self.assertFalse(any(name=='MOVE_999' for name in f.log));self.assertLessEqual(r['parentEmptyCheckCount'],8)
            self.assertNotEqual(r['controllerRestoration'],'RESTORED')
            if slot<=6:self.assertFalse(r['emptyConfigObserved'])

    def test_parent_read_counters_enforced_before_io(self):
        f=Guest()
        with f.patches():
            e=p.Experiment(NONCE);e.initialize()
            e.r.update(snapshotCount=3,parentDirectReadCount=3)
            with self.assertRaises(p.Failure):e.snapshot()
            e.r.update(parentEmptyCheckCount=8,parentDirectReadCount=11)
            with self.assertRaises(p.Failure):e.empty_parent()
            self.assertEqual(e.r['parentDirectReadCount'],11)

    def test_bounded_spawn_snapshots_and_no_unbounded_drain(self):
        f=Guest();called=[0]
        def spawn(g):
            called[0]+=1
            if called[0]>=2:
                pid=500+called[0];g.locations[pid]=[];g.starts[pid]=888
        f.spawner=spawn;r=f.run()
        self.assertEqual(r['outcome'],'BOUND_REACHED');self.assertEqual(r['snapshotCount'],3);self.assertNotIn('ENABLE',f.log)

    def test_pid_zero_overflow_existing_child_and_wrong_mount_no_migration(self):
        for kind in ['zero','many','child','mount']:
            f=Guest()
            if kind=='zero':f.locations[0]=[]
            if kind=='many':
                for pid in range(500,533):f.locations[pid]=[];f.starts[pid]=888
            if kind=='child':f.foreign_child=True
            if kind=='mount':f.fd_bad=True
            r=f.run();self.assertEqual(r['outcome'],'BOUND_REACHED' if kind=='many' else 'GUARD_BLOCKED');self.assertEqual(f.log,[])

    def test_task_exit_reuse_or_source_change_before_each_move(self):
        for kind in ['exit','reuse','source']:
            f=Guest()
            def hook(e):
                original=e.move
                def move(pid,own=False):
                    if not own:
                        if kind=='exit':f.dead.add(pid)
                        if kind=='reuse':f.starts[pid]+=1
                        if kind=='source':f.locations[pid]=['other']
                    return original(pid,own)
                e.move=move
            r=f.run(hook);self.assertNotIn('MOVE_456',f.log);self.assertNotIn('ENABLE',f.log)

    def test_post_move_identity_race_is_uncertain_no_false_atomic_claim(self):
        f=Guest();original=f.event
        def event(name,fn):
            original(name,fn)
            if name=='MOVE_456':f.starts[456]+=1
        f.event=event;r=f.run()
        self.assertTrue(r['mutationUncertain']);self.assertFalse(r['atomicSourceGuarantee']);self.assertNotIn('ENABLE',f.log)

    def test_deadline_at_each_mutation_stops_without_extra_move(self):
        for target in ['CREATE_MANAGEMENT','SELF_IN_MANAGEMENT','MIGRATING_MANAGEMENT','ENABLE_MEMORY','CREATE_LEARNER','MEMORY_MAX','MEMORY_SWAP','OOM_GROUP','REMOVE_LEARNER','DISABLE_MEMORY']:
            f=Guest()
            def hook(e):
                original=e.action
                def action(stage,fn):
                    if stage==target:e.deadline=0
                    return original(stage,fn)
                e.action=action
            r=f.run(hook);self.assertFalse(r['originalTopologyRestored']);self.assertLessEqual(r['migrationAttempts'],32)

    def test_parser_identity_no_names_retained_and_bounded_members(self):
        self.assertEqual(p.parse_start('123 (private (comm)) '+' '.join(['S']+['0']*18+['999']),123),999)
        for raw in ['0\n','-1\n','123 name\n']:
            with self.assertRaises(p.Failure):p.parse_members(raw)
        with self.assertRaises(p.Failure):p.parse_members(''.join(str(i)+'\n' for i in range(1,34)))

    def test_exact32_move_bound_including_self_and_failed_attempts(self):
        f=Guest()
        for pid in range(500,530):f.locations[pid]=[];f.starts[pid]=888
        r=f.run();self.assertTrue(r['emptyConfigObserved']);self.assertEqual(r['migrationAttempts'],32)
        self.assertEqual(r['moveAcknowledgedCount'],32);self.assertEqual(r['movedCount'],32)

    def test_missing_pidfd_or_fd_budget_stops_before_any_movement(self):
        import resource
        f=Guest()
        with f.patches(),patch.object(p.os,'pidfd_open',side_effect=PermissionError(errno.EPERM,'private')):
            r=p.Experiment(NONCE).execute()
        self.assertEqual(r['outcome'],'GUARD_BLOCKED');self.assertEqual(f.log,[])
        f=Guest()
        with f.patches(),patch.object(resource,'getrlimit',return_value=(64,64)):
            r=p.Experiment(NONCE).execute()
        self.assertEqual(r['failure'],'FD_CAPACITY');self.assertEqual(f.log,[])

    def test_limit_drift_or_foreign_child_before_enable_stops_without_repair(self):
        for kind in ['limits','child']:
            f=Guest();original=f.event
            def event(name,fn):
                original(name,fn)
                if name=='MOVE_456':
                    if kind=='limits':f.change_limits=True
                    else:f.foreign_child=True
            f.event=event;r=f.run();self.assertNotIn('ENABLE',f.log);self.assertFalse(r['emptyConfigObserved'])

    def test_guarded_left_for_stop_never_forces_foreign_child_cleanup(self):
        f=Guest();original=f.event
        def event(name,fn):
            original(name,fn)
            if name=='WRITE_memory.oom.group':f.foreign_child=True
        f.event=event;r=f.run()
        self.assertTrue(r['emptyConfigObserved']);self.assertEqual(r['controllerRestoration'],'LEFT_FOR_VM_STOP')
        self.assertFalse(r['learnerRemoved']);self.assertNotIn('DISABLE',f.log);self.assertNotIn('REMOVE_L',f.log)

    def test_learner_nonempty_readback_failure_and_witness_change(self):
        for kind in ['nonempty','readback','witness']:
            f=Guest();original=f.event
            def event(name,fn):
                original(name,fn)
                if name=='WRITE_memory.max':
                    if kind=='nonempty':f.locations[999]=[L];f.starts[999]=999
                    if kind=='readback':f.groups[L]['memory.max']='wrong'
                    if kind=='witness':f.fd_bad=True
            f.event=event;r=f.run();self.assertFalse(r['emptyConfigObserved']);self.assertNotIn('WRITE_memory.oom.group',f.log)

    def test_lowlevel_emptiness_reads_one_byte_only_and_stops(self):
        f=Guest()
        with f.patches(),patch.object(p.os,'read',return_value=b'x') as read:
            e=p.Experiment(NONCE);e.initialize()
            with self.assertRaises(p.Failure):e.empty_parent()
            read.assert_called_once_with(301,1)
            self.assertEqual(e.r['parentEmptyCheckCount'],1);self.assertEqual(e.r['parentDirectReadCount'],2)

    def test_static_write_helper_regular_single_write_and_close(self):
        with patch.object(p.os,'open',return_value=5) as opened,patch.object(p.os,'fstat',return_value=types.SimpleNamespace(st_mode=stat.S_IFREG)),patch.object(p.os,'write',return_value=1) as write,patch.object(p.os,'close') as close:
            with self.assertRaises(p.Failure):p.write_relative(100,'cgroup.subtree_control','+memory')
            self.assertTrue(opened.call_args.args[1]&p.os.O_NOFOLLOW)
            write.assert_called_once_with(5,b'+memory');close.assert_called_once_with(5)

    def test_root_context_nonce_and_protected_result_exclusive(self):
        import tempfile
        with patch.object(p.sys,'platform','other'):self.assertEqual(p.root_guard(),77)
        with patch.object(p.sys,'platform','linux'),patch.object(p.os,'getresuid',return_value=(0,0,0),create=True),patch.object(p.os,'getuid',return_value=0),patch.object(p.os,'geteuid',return_value=0),patch.dict(p.os.environ,{'TOKEN':'private'},clear=True):self.assertEqual(p.root_guard(),78)
        with patch.object(p,'root_guard',return_value=0),patch.object(p.sys,'argv',['-c','invalid']),patch.object(p,'run') as run:
            self.assertEqual(p.main(),78);run.assert_not_called()
        result=Guest().run()
        with tempfile.TemporaryDirectory() as directory:
            base=pathlib.Path(directory);base.chmod(0o700);actual=p.os.fstat
            def info(fd):
                i=actual(fd);return types.SimpleNamespace(st_mode=i.st_mode,st_uid=0)
            with patch.object(p,'ROOT',directory),patch.object(p.os,'fstat',side_effect=info),patch.object(p.os,'getresuid',return_value=(0,0,0),create=True),patch.object(p.Experiment,'execute',return_value=result):
                self.assertEqual(p.run(NONCE),0)
                with self.assertRaises(FileExistsError):p.run(NONCE)
            self.assertEqual({f.name for f in base.iterdir()},{'job-claimed','cgroup-management-empty.json'})
            self.assertTrue(all(stat.S_IMODE(f.stat().st_mode)==0o600 for f in base.iterdir()))
            self.assertLessEqual((base/'cgroup-management-empty.json').stat().st_size,4096)

    def test_duplicate_pid_rejected_before_set_and_overflow_before_dedup(self):
        for raw,code in [('123\n123\n','PID_DUPLICATE'),('123\n'*33,'MEMBER_BOUND')]:
            with self.assertRaises(p.Failure) as error:p.parse_members(raw)
            self.assertEqual(error.exception.code,code)

    def test_each_limit_readback_io_or_wrong_value_means_uncertain_no_more_mutations(self):
        for name in ['memory.max','memory.swap.max','memory.oom.group']:
            for mode in ['io','value','identity']:
                with self.subTest(name=name,mode=mode):
                    f=Guest();original=f.read
                    def read(key,limit,directory=None):
                        if directory==102 and key==name and 'WRITE_'+name in f.log:
                            if mode=='io':raise OSError(errno.EIO,'private')
                            if mode=='value':return 'wrong\n'
                            f.fd_bad=True;raise p.Failure('CHILD_CHANGED')
                        return original(key,limit,directory)
                    f.read=read;r=f.run()
                    self.assertTrue(r['mutationUncertain']);self.assertEqual(r['outcome'],'MUTATION_UNCERTAIN')
                    self.assertEqual(f.log[-1],'WRITE_'+name)
                    self.assertNotIn('REMOVE_L',f.log);self.assertNotIn('DISABLE',f.log)

    def test_syscall_deadline_between_open_stat_read_prevents_later_io_closes_fd(self):
        old=p._IO_DEADLINE;p._IO_DEADLINE=2
        try:
            clock=[0]
            def opened(*_args,**_kwargs):clock[0]=3;return 5
            with patch.object(p.time,'monotonic',side_effect=lambda:clock[0]),patch.object(p.os,'open',side_effect=opened),patch.object(p.os,'fstat') as fstat,patch.object(p.os,'close') as close:
                with self.assertRaises(p.Failure):p.read_at('fixed',4)
                fstat.assert_not_called();close.assert_called_once_with(5)
            clock[0]=0
            def info(_):clock[0]=3;return types.SimpleNamespace(st_mode=stat.S_IFREG)
            with patch.object(p.time,'monotonic',side_effect=lambda:clock[0]),patch.object(p.os,'open',return_value=5),patch.object(p.os,'fstat',side_effect=info),patch.object(p.os,'write') as write,patch.object(p.os,'close') as close:
                with self.assertRaises(p.Failure):p.write_relative(100,'fixed','value')
                write.assert_not_called();close.assert_called_once_with(5)
        finally:p._IO_DEADLINE=old

    def test_open_parent_component_owner_mode_mnt_witness(self):
        old=p._IO_DEADLINE;p._IO_DEADLINE=None
        try:
            for kind in ['owner','mode','mnt','path']:
                info=types.SimpleNamespace(st_mode=stat.S_IFDIR|0o755,st_uid=0,st_dev=27,st_ino=5)
                entry=types.SimpleNamespace(**vars(info))
                if kind=='owner':entry.st_uid=1
                if kind=='mode':entry.st_mode=stat.S_IFDIR|0o777
                if kind=='path':entry.st_ino=6
                with patch.object(p.os,'open',return_value=5),patch.object(p.os,'fstat',return_value=info),patch.object(p.os,'stat',return_value=entry),patch.object(p.os,'close'),patch.object(p.os,'major',return_value=0),patch.object(p.os,'minor',return_value=27),patch.object(p,'fd_mount_id',return_value='99' if kind=='mnt' else '29'):
                    with self.assertRaises(p.Failure):p.open_parent([], '0:27','29')
        finally:p._IO_DEADLINE=old

    def test_same_deadline_covers_claim_experiment_and_protected_result(self):
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            base=pathlib.Path(directory);base.chmod(0o700);clock=[0];actual=p.os.fstat
            def info(fd):
                i=actual(fd);return types.SimpleNamespace(st_uid=0,st_mode=i.st_mode)
            # Return an already safe fixture result while advancing only after construction.
            result=Guest().run()
            def experiment(_self):clock[0]=3;return result
            with patch.object(p,'ROOT',directory),patch.object(p.time,'monotonic',side_effect=lambda:clock[0]),patch.object(p.os,'fstat',side_effect=info),patch.object(p.os,'getresuid',return_value=(0,0,0),create=True),patch.object(p.Experiment,'execute',experiment):
                with self.assertRaises(p.Failure):p.run(NONCE)
            self.assertEqual({f.name for f in base.iterdir()},{'job-claimed'})

    def test_second_service_move_uncertainty_resets_latest_operation_flags(self):
        f=Guest('MOVE_789',True);f.locations[789]=[];f.starts[789]=888
        r=f.run()
        self.assertTrue(r['mutationUncertain']);self.assertEqual(r['movedCount'],2)
        self.assertEqual(r['operations']['MIGRATING_MANAGEMENT'],{'attempted':True,'acknowledged':False,'verified':False,'uncertain':True})
        self.assertNotIn('ENABLE',f.log)

    def test_no_signal_freeze_ptrace_or_provider_ancestor_mutations_in_source(self):
        raw=path.read_bytes();self.assertLessEqual(len(raw),32768);raw.decode('ascii');tree=ast.parse(raw)
        calls=[n.func.attr for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute)]
        for name in ['kill','pidfd_send_signal','fork','system','unshare','setns','chmod','chown','ptrace']:
            self.assertNotIn(name,calls)
        self.assertNotIn('import subprocess',raw.decode());self.assertNotIn('cgroup.freeze',raw.decode())


if __name__=='__main__':unittest.main()
