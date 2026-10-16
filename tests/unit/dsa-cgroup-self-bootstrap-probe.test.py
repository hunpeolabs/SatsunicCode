"""Synthetic stateful cgroup filesystem. Never touches host cgroups or processes."""
import ast
import errno
import importlib.util
import pathlib
import stat
import types
import unittest
from contextlib import ExitStack
from unittest.mock import patch

path = pathlib.Path(__file__).parents[2] / 'functions/runner/qualification-cgroup-self-bootstrap-probe.py'
spec = importlib.util.spec_from_file_location('self_probe', path)
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
NONCE = '90e16c42-780a-4f70-bdb5-5d81242bc1be'
SUP = 'feedcode-supervisor-' + NONCE.replace('-', '')
LEARN = 'feedcode-learner-' + NONCE.replace('-', '')


class Filesystem:
    def __init__(self, fail=None, after=False):
        self.groups = {}
        self.fds = {100: ''}
        self.enabled = set()
        self.pid = 123
        self.location = ''
        self.foreign = set()
        self.log = []
        self.fail = fail
        self.after = after
        self.fired = False
        self.mismatch = False
        self.unexpected_child = False
        self.changed_baseline = False
        self.zero = False
        self.duplicate = False
        self.deadline = False

    def event(self, name, callback):
        self.log.append(name)
        failing = self.fail == name and not self.fired
        if failing:
            self.fired = True
            if not self.after:
                raise OSError(errno.EACCES, 'private-fault')
        callback()
        if failing:
            raise OSError(errno.EIO, 'private-uncertain')

    def mkdir(self, name, mode, dir_fd):
        assert dir_fd == 100 and mode == 0o755
        kind = 'supervisor' if name == SUP else 'learner'
        def create():
            if name in self.groups:
                raise FileExistsError()
            self.groups[name] = {}
            self.fds[101 if name == SUP else 102] = name
        self.event('mkdir_' + kind, create)

    def rmdir(self, name, dir_fd):
        assert dir_fd == 100 and self.location != name
        self.event('remove_' + ('supervisor' if name == SUP else 'learner'), lambda:self.groups.pop(name))

    def open(self, name, flags, dir_fd=None):
        assert dir_fd == 100 and flags & p.os.O_NOFOLLOW
        key = 'open_' + ('supervisor' if name == SUP else 'learner')
        self.event(key, lambda:None)
        return 101 if name == SUP else 102

    def info(self, name, dir_fd, follow_symlinks):
        assert dir_fd == 100 and follow_symlinks is False
        if name not in self.groups:
            raise FileNotFoundError(errno.ENOENT, 'private')
        return types.SimpleNamespace(st_dev=1, st_ino=101 if name == SUP else 102, st_mode=stat.S_IFDIR | 0o755, st_uid=0)

    def identity(self, fd):
        return (1, fd)

    def child_names(self, fd):
        if fd == 100:
            return set(self.groups) | ({'foreign-child'} if self.unexpected_child else set())
        return set()

    def read(self, name, limit, directory=None):
        if name == '/proc/self/cgroup':
            return '0::/' + self.location + '\n'
        if name == '/proc/self/mountinfo':
            return '29 20 0:27 / /sys/fs/cgroup rw - cgroup2 cgroup rw\n'
        if name == 'cgroup.type':
            return 'domain\n'
        if name == 'cgroup.controllers':
            return 'cpu memory\n'
        if name == 'cgroup.subtree_control':
            return ' '.join(sorted(self.enabled | ({'cpu'} if self.changed_baseline else set())))
        if name == 'cgroup.procs':
            if directory == 100:
                values = set(self.foreign) | ({self.pid} if self.location == '' else set())
                if self.zero:
                    values.add(0)
                return ''.join(str(v)+'\n' for v in values) + (str(self.pid)+'\n' if self.duplicate and self.location == '' else '')
            return str(self.pid)+'\n' if self.location == self.fds[directory] else ''
        if directory == 100:
            return 'max\n' if name == 'memory.max' else '0\n'
        if self.mismatch and name == 'memory.swap.max':
            return 'private-mismatch\n'
        return self.groups[self.fds[directory]].get(name, '0') + '\n'

    def write(self, fd, name, value):
        if name == 'cgroup.procs':
            assert value == str(self.pid), 'foreign PID mutation forbidden'
            restoring = fd == 100
            if restoring:
                assert not self.enabled, 'restore before disabling memory'
            self.event('restore_self' if restoring else 'move_self', lambda:setattr(self, 'location', self.fds[fd]))
        elif name == 'cgroup.subtree_control':
            assert fd == 100 and value in ('+memory', '-memory')
            assert self.location == SUP and not self.foreign
            self.event('enable_memory' if value[0] == '+' else 'disable_memory', lambda:self.enabled.add('memory') if value[0] == '+' else self.enabled.remove('memory'))
        else:
            assert fd == 102 and name in ('memory.max','memory.swap.max','memory.oom.group')
            self.event('write_' + name, lambda:self.groups[LEARN].__setitem__(name,value))

    def patches(self):
        stack = ExitStack()
        for obj, key, value in [(p,'self_identity',lambda:(self.pid,999)),(p,'read_at',self.read),(p,'open_parent',lambda *_:100),(p,'identity',self.identity),(p,'children',self.child_names),(p,'write_at',self.write),(p.os,'mkdir',self.mkdir),(p.os,'rmdir',self.rmdir),(p.os,'open',self.open),(p.os,'stat',self.info),(p.os,'close',lambda *_:None)]:
            stack.enter_context(patch.object(obj,key,side_effect=value))
        return stack

    def run(self):
        with self.patches():
            return p.Experiment(NONCE).execute()


class SelfBootstrapTests(unittest.TestCase):
    def test_complete_exact_sequence_restores_state_no_foreign_moves(self):
        f = Filesystem()
        result = f.run()
        self.assertEqual(result['outcome'],'EMPTY_GROUP_SETUP_AND_CLEANUP_VERIFIED_NOT_DSA')
        self.assertEqual(result['cleanup'],'COMPLETE')
        self.assertEqual(f.log,['mkdir_supervisor','open_supervisor','move_self','enable_memory','mkdir_learner','open_learner','write_memory.max','write_memory.swap.max','write_memory.oom.group','remove_learner','disable_memory','restore_self','remove_supervisor'])
        self.assertEqual(f.groups,{})
        self.assertEqual(f.enabled,set())
        self.assertEqual(f.location,'')
        self.assertEqual(result['ownershipAttested'],'NOT_VERIFIED')

    def test_duplicate_own_pid_allowed(self):
        f=Filesystem();f.duplicate=True
        self.assertEqual(f.run()['cleanup'],'COMPLETE')

    def test_foreign_zero_and_existing_child_guard_no_mutation(self):
        for option in ('foreign','zero','unexpected_child'):
            f=Filesystem()
            setattr(f,option,{456} if option=='foreign' else True)
            result=f.run()
            self.assertEqual(result['outcome'],'GUARD_BLOCKED')
            self.assertEqual(f.log,[])

    def test_each_mutation_failure_or_ambiguous_completion_stops_without_retry(self):
        names=['mkdir_supervisor','open_supervisor','move_self','enable_memory','mkdir_learner','open_learner','write_memory.max','write_memory.swap.max','write_memory.oom.group','remove_learner','disable_memory','restore_self','remove_supervisor']
        for name in names:
            for after in (False,True):
                with self.subTest(name=name,after=after):
                    f=Filesystem(name,after)
                    result=f.run()
                    self.assertEqual(result['outcome'],'CLEANUP_UNCERTAIN')
                    self.assertEqual(result['cleanup'],'UNCERTAIN')
                    self.assertEqual(f.log.count(name),1)
                    self.assertEqual(f.log[-1],name)
                    self.assertNotIn('private',str(result))

    def test_readback_mismatch_cleanly_rolls_back_owned_empty_groups(self):
        f=Filesystem();f.mismatch=True
        result=f.run()
        self.assertEqual(result['outcome'],'FAILED_CLEAN')
        self.assertEqual(result['cleanup'],'COMPLETE')
        self.assertEqual(f.groups,{})
        self.assertEqual(f.location,'')
        self.assertEqual(f.enabled,set())

    def test_foreign_activity_and_controller_race_never_force_cleanup(self):
        for race in ('foreign','unexpected_child','changed_baseline'):
            f=Filesystem()
            original=f.event
            def event(name,callback):
                original(name,callback)
                if name=='move_self':
                    setattr(f,race,{456} if race=='foreign' else True)
            f.event=event
            result=f.run()
            self.assertEqual(result['cleanup'],'UNCERTAIN')
            self.assertNotIn('enable_memory',f.log)
            self.assertNotIn('restore_self',f.log)

    def test_witness_replacement_after_mkdir_never_removed(self):
        f=Filesystem()
        original=f.info
        def foreign(*args,**kwargs):
            value=original(*args,**kwargs);value.st_ino=555
            return value
        f.info=foreign
        result=f.run()
        self.assertEqual(result['cleanup'],'UNCERTAIN')
        self.assertEqual(f.log,['mkdir_supervisor','open_supervisor'])

    def test_foreign_child_after_enable_preserves_controller_for_terminal_stop(self):
        f=Filesystem()
        original=f.event
        def event(name,callback):
            original(name,callback)
            if name=='enable_memory':
                f.unexpected_child=True
        f.event=event
        result=f.run()
        self.assertEqual(result['cleanup'],'UNCERTAIN')
        self.assertNotIn('disable_memory',f.log)
        self.assertNotIn('restore_self',f.log)

    def test_timeout_after_mutation_never_unbounded_cleanup(self):
        f=Filesystem()
        with f.patches():
            experiment=p.Experiment(NONCE)
            original=f.event
            def event(name,callback):
                original(name,callback)
                if name=='move_self':
                    experiment.deadline=0
            f.event=event
            result=experiment.execute()
        self.assertEqual(result['cleanup'],'UNCERTAIN')
        self.assertEqual(f.log[-1],'move_self')

    def test_child_device_replacement_no_adoption_or_removal(self):
        f=Filesystem()
        f.identity=lambda fd:(2 if fd!=100 else 1,fd)
        result=f.run()
        self.assertEqual(result['cleanup'],'UNCERTAIN')
        self.assertEqual(f.log,['mkdir_supervisor','open_supervisor'])

    def test_timeout_before_first_mutation(self):
        f=Filesystem()
        with f.patches():
            experiment=p.Experiment(NONCE)
            experiment.deadline=0
            result=experiment.execute()
        self.assertEqual(result['outcome'],'GUARD_BLOCKED')
        self.assertEqual(f.log,[])

    def test_malformed_and_namespace_invisible_pid_rejected(self):
        for raw in ('0\n','-1\n','private\n','1 2\n','123\n0\n'):
            with self.subTest(raw=raw),self.assertRaises(p.GuardFailure):
                p.pids(raw)
        self.assertEqual(p.pids('123\n123\n'),{123})

    def test_self_stat_uses_stable_starttime_and_handles_parentheses(self):
        fields=['S']+['0']*18+['999']
        with patch.object(p.os,'getpid',return_value=123),patch.object(p,'read_at',return_value='123 (owned (name)) '+' '.join(fields)):
            self.assertEqual(p.self_identity(),(123,999))
        with patch.object(p.os,'getpid',return_value=123),patch.object(p,'read_at',return_value='456 (foreign) '+' '.join(fields)),self.assertRaises(p.GuardFailure):
            p.self_identity()

    def test_cleanup_supervisor_foreign_pid_child_or_membership_drift_no_disable(self):
        for race in ('pid','child','membership'):
            with self.subTest(race=race):
                f=Filesystem()
                original_event, original_read, original_children=f.event,f.read,f.child_names
                active=[False]
                def event(name,callback):
                    original_event(name,callback)
                    if name=='remove_learner':active[0]=True
                def read(name,limit,directory=None):
                    if active[0] and race=='pid' and name=='cgroup.procs' and directory==101:
                        return '123\n456\n'
                    if active[0] and race=='membership' and name=='/proc/self/cgroup':
                        return '0::/foreign\n'
                    return original_read(name,limit,directory)
                def child_names(fd):
                    return {'foreign-child'} if active[0] and race=='child' and fd==101 else original_children(fd)
                f.event,f.read,f.child_names=event,read,child_names
                result=f.run()
                self.assertEqual(result['cleanup'],'UNCERTAIN')
                self.assertNotIn('disable_memory',f.log)
                self.assertNotIn('restore_self',f.log)

    def test_learner_races_before_each_limit_write_stop_further_writes(self):
        for trigger in ('open_learner','write_memory.max','write_memory.swap.max'):
            for race in ('child','parentchild','controller'):
                with self.subTest(trigger=trigger,race=race):
                    f=Filesystem()
                    original_event,original_children=f.event,f.child_names
                    active=[False]
                    def event(name,callback):
                        original_event(name,callback)
                        if name==trigger:
                            active[0]=True
                            if race=='parentchild':f.unexpected_child=True
                            if race=='controller':f.changed_baseline=True
                    def child_names(fd):
                        return {'foreign-child'} if active[0] and race=='child' and fd==102 else original_children(fd)
                    f.event,f.child_names=event,child_names
                    result=f.run()
                    self.assertEqual(result['cleanup'],'UNCERTAIN')
                    for next_write in ({'open_learner':['write_memory.max','write_memory.swap.max','write_memory.oom.group'],'write_memory.max':['write_memory.swap.max','write_memory.oom.group'],'write_memory.swap.max':['write_memory.oom.group']}[trigger]):
                        self.assertNotIn(next_write,f.log)
                    self.assertNotIn('disable_memory',f.log)

    def test_guard_before_metadata_and_bad_nonce(self):
        with patch.object(p,'root_guard',return_value=77),patch.object(p,'run') as run:
            self.assertEqual(p.main(),77)
            run.assert_not_called()
        with patch.object(p,'root_guard',return_value=0),patch.object(p.sys,'argv',['-c','bad']),patch.object(p,'run') as run:
            self.assertEqual(p.main(),78)
            run.assert_not_called()

    def test_directory_scan_rejects_symlink_unknown_and_overflow(self):
        class Entries:
            def __init__(self,items):self.items=items
            def __enter__(self):return iter(self.items)
            def __exit__(self,*_):pass
        for mode,count in [(stat.S_IFLNK|0o777,1),(stat.S_IFSOCK|0o600,1),(stat.S_IFREG|0o444,513)]:
            entries=[types.SimpleNamespace(name='fixed',stat=lambda **_:types.SimpleNamespace(st_mode=mode))]*count
            with self.subTest(mode=mode,count=count),patch.object(p.os,'scandir',return_value=Entries(entries)),self.assertRaises(p.GuardFailure):
                p.children(100)

    def test_write_helper_no_follow_regular_single_write_and_close(self):
        with patch.object(p.os,'open',return_value=9) as opened,patch.object(p.os,'fstat',return_value=types.SimpleNamespace(st_mode=stat.S_IFREG|0o644)),patch.object(p.os,'write',return_value=1) as written,patch.object(p.os,'close') as closed:
            with self.assertRaises(p.GuardFailure):
                p.write_at(100,'cgroup.subtree_control','+memory')
            self.assertTrue(opened.call_args.args[1] & p.os.O_NOFOLLOW)
            self.assertEqual(opened.call_args.kwargs['dir_fd'],100)
            written.assert_called_once_with(9,b'+memory')
            closed.assert_called_once_with(9)

    def test_existing_nonce_group_never_adopted_or_removed(self):
        f=Filesystem();f.groups[SUP]={}
        result=f.run()
        self.assertEqual(result['outcome'],'GUARD_BLOCKED')
        self.assertEqual(f.log,[])

    def test_source_no_learner_network_subprocess_or_ancestor_mutations(self):
        raw=path.read_bytes();raw.decode('ascii');self.assertLessEqual(len(raw),32768)
        tree=ast.parse(raw)
        names=[n.func.attr for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute)]
        for forbidden in ('system','fork','kill','chmod','chown','unshare','setns'):
            self.assertNotIn(forbidden,names)
        self.assertNotIn(b'import subprocess',raw)
        self.assertNotIn(b'import socket',raw)
        self.assertNotIn(b'memory-group.py',raw)


if __name__=='__main__':
    unittest.main()
