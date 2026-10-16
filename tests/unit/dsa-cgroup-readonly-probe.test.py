"""Synthetic fixtures only. No host cgroup reads, writes or child processes."""
import ast
import errno
import json
import importlib.util
import pathlib
import types
import unittest
from unittest.mock import patch

path = pathlib.Path(__file__).parents[2] / 'functions/runner/qualification-cgroup-readonly-probe.py'
spec = importlib.util.spec_from_file_location('readonly_probe', path)
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)


def mount(root='/', point='/sys/fs/cgroup', options='rw', device='0:27'):
    return f'29 20 {device} {root} {point} {options} - cgroup2 cgroup {options}\n'


class ReadonlyTests(unittest.TestCase):
    def test_source_bounded_and_no_cgroup_mutation_primitives(self):
        raw = path.read_bytes()
        self.assertLessEqual(len(raw), 16384)
        raw.decode('ascii')
        tree = ast.parse(raw)
        imports = [n for n in ast.walk(tree) if isinstance(n, (ast.Import, ast.ImportFrom))]
        self.assertFalse(any(any(a.name in ('subprocess', 'socket', 'ctypes') for a in n.names) for n in imports))
        calls = [n.func.attr for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)]
        for forbidden in ('mkdir', 'rmdir', 'chmod', 'chown', 'system', 'execv', 'fork', 'unshare'):
            self.assertNotIn(forbidden, calls)
        self.assertNotIn('memory-group.py', raw.decode())

    def test_mapping_root_and_subtree(self):
        self.assertEqual(p.resolve_contract('0::/\n', mount()), ([], '0:27', False, True))
        self.assertEqual(p.resolve_contract('0::/guest/task\n', mount('/guest')), (['task'], '0:27', False, False))
        self.assertEqual(p.resolve_contract('0::/guest\n', mount('/guest', options='ro')), ([], '0:27', True, False))

    def test_namespace_relative_root_unresolved(self):
        with self.assertRaisesRegex(ValueError, 'MAPPING_UNRESOLVED'):
            p.resolve_contract('0::/\n', mount('/guest'))

    def test_missing_ambiguous_non_cgroup(self):
        for content, code in [('', 'MOUNT_MISSING'), (mount()+mount(), 'MOUNT_AMBIGUOUS'), (mount().replace('cgroup2', 'tmpfs'), 'MOUNT_INVALID')]:
            with self.subTest(code=code), self.assertRaisesRegex(ValueError, code):
                p.resolve_contract('0::/\n', content)

    def test_unsafe_memberships_and_escapes(self):
        for member in ('../a', '/..', '/a/../b', '/a//b', '/a/.', '/a\x00b', '/'+'x'*256):
            with self.subTest(member=member), self.assertRaises(ValueError):
                p.resolve_contract('0::'+member+'\n', mount())
        with self.assertRaisesRegex(ValueError, 'ESCAPE_INVALID'):
            p.resolve_contract('0::/\n', mount('/bad\\099'))
        self.assertEqual(p.unescape('/a\\040b\\134c'), '/a b\\c')
        with self.assertRaises(ValueError):
            p.resolve_contract('0::/\n0::/\n', mount())
        with self.assertRaises(ValueError):
            p.resolve_contract('0::/\n', mount()*2049)

    def test_read_error_enums_and_unknown_not_false(self):
        for error, state in [(OSError(errno.ENOENT, 'private'), 'MISSING'), (OSError(errno.EACCES, 'private'), 'PERMISSION_DENIED'), (OSError(errno.ELOOP, 'private'), 'SYMLINK_REJECTED'), (OSError(errno.EIO, 'private'), 'OTHER_IO'), (p.ReadFailure('OVERSIZE'), 'OVERSIZE'), (UnicodeError('private'), 'DECODE_INVALID')]:
            with self.subTest(state=state), patch.object(p, 'read_at', side_effect=error):
                self.assertEqual(p.observation(9, 'cgroup.controllers', 4096, p.controller), {'readState': state, 'value': None})

    def test_available_not_enabled_independent(self):
        with patch.object(p, 'read_at', side_effect=['cpu memory\n', '\n']):
            self.assertEqual(p.observation(9, 'cgroup.controllers', 4096, p.controller)['value'], True)
            self.assertEqual(p.observation(9, 'cgroup.subtree_control', 4096, p.controller)['value'], False)
        for malformed in ('+memory', 'memory memory', 'MEMORY'):
            with self.assertRaises(p.ReadFailure):
                p.controller(malformed)
        self.assertEqual(p.group_type('domain threaded\n'), 'DOMAIN_THREADED')
        self.assertTrue(p.processes('123\n456\n'))
        self.assertFalse(p.processes(''))
        with self.assertRaises(p.ReadFailure):
            p.processes('private\n')

    def test_read_at_bounds_type_decode_and_close(self):
        for raw, mode, expected in [(b'12345', 0o100444, 'OVERSIZE'), (b'\xff', 0o100444, 'DECODE_INVALID'), (b'', 0o040755, 'NOT_REGULAR')]:
            chunks = iter([raw, b''])
            with self.subTest(expected=expected), patch.object(p.os, 'open', return_value=9), patch.object(p.os, 'fstat', return_value=types.SimpleNamespace(st_mode=mode)), patch.object(p.os, 'read', side_effect=lambda *_:next(chunks)), patch.object(p.os, 'close') as close:
                try:
                    p.read_at('fixed', 4, 8)
                    self.fail('expected read failure')
                except Exception as error:
                    self.assertEqual(p.error_state(error), expected)
                close.assert_called_once_with(9)

    def test_partial_reads_are_accumulated(self):
        with patch.object(p.os, 'open', return_value=9), patch.object(p.os, 'fstat', return_value=types.SimpleNamespace(st_mode=0o100444)), patch.object(p.os, 'read', side_effect=[b'me', b'mory', b'']), patch.object(p.os, 'close'):
            self.assertEqual(p.read_at('fixed', 8, 8), 'memory')

    def test_missing_parent_never_interprets_controllers(self):
        with patch.object(p, 'read_at', side_effect=['0::/\n', mount()]), patch.object(p, 'open_parent', side_effect=FileNotFoundError(errno.ENOENT, 'private')):
            result = p.diagnostic()
            self.assertEqual(result['mappingState'], 'PARENT_UNAVAILABLE')
            self.assertFalse(result['selectedParentExists'])
            self.assertIsNone(result['memoryAvailable']['value'])
            self.assertNotIn('private', str(result))

    def test_mount_identity_and_nofollow(self):
        with patch.object(p.os, 'open', side_effect=[3,4,5,6]), patch.object(p.os, 'stat', return_value=types.SimpleNamespace(st_mode=0o040755)), patch.object(p.os, 'close') as close, patch.object(p.os, 'fstat', return_value=types.SimpleNamespace(st_dev=1)), patch.object(p.os, 'major', return_value=0), patch.object(p.os, 'minor', return_value=99):
            with self.assertRaisesRegex(ValueError, 'MOUNT_IDENTITY_MISMATCH'):
                p.open_parent([], '0:27')
            self.assertEqual(close.call_count, 4)

    def test_relative_reserved_component_names_only_check_device_after_mount(self):
        devices = [types.SimpleNamespace(st_dev=1)] * 4
        with patch.object(p.os, 'open', side_effect=[3,4,5,6,7,8,9]) as opened, patch.object(p.os, 'stat', return_value=types.SimpleNamespace(st_mode=0o040755)), patch.object(p.os, 'fstat', side_effect=devices) as fstat, patch.object(p.os, 'major', return_value=0), patch.object(p.os, 'minor', return_value=27), patch.object(p.os, 'close'):
            self.assertEqual(p.open_parent(['sys', 'fs', 'cgroup'], '0:27'), 9)
            self.assertEqual(fstat.call_count, 4)
            self.assertTrue(all(call.args[1] & p.os.O_NOFOLLOW for call in opened.call_args_list))

    def test_symlink_directory_rejected_without_following(self):
        with patch.object(p.os, 'open', return_value=3) as opened, patch.object(p.os, 'stat', return_value=types.SimpleNamespace(st_mode=0o120777)), patch.object(p.os, 'close') as close:
            with self.assertRaises(p.ReadFailure) as raised:
                p.open_parent([], '0:27')
            self.assertEqual(raised.exception.state, 'SYMLINK_REJECTED')
            opened.assert_called_once()
            close.assert_called_once_with(3)

    def test_diagnostic_complete_metadata_never_claims_delegation(self):
        fixed = {'/proc/self/cgroup':'0::/\n', '/proc/self/mountinfo':mount(), 'cgroup.controllers':'cpu memory\n', 'cgroup.subtree_control':'cpu\n', 'cgroup.type':'domain\n', 'cgroup.procs':'12\n', 'memory.max':'max\n', 'memory.swap.max':'0\n', 'memory.oom.group':'1\n'}
        with patch.object(p, 'read_at', side_effect=lambda name, *_:fixed[name]), patch.object(p, 'open_parent', return_value=9), patch.object(p.os, 'fstat', return_value=types.SimpleNamespace(st_uid=0,st_mode=0o40755)), patch.object(p.os, 'close'):
            result = p.diagnostic()
            self.assertTrue(result['memoryAvailable']['value'])
            self.assertFalse(result['memoryEnabledForChildren']['value'])
            self.assertEqual(result['ownershipAttested'], 'NOT_VERIFIED')
            self.assertTrue(result['directProcessesPresent']['value'])
            self.assertNotIn('12', json.dumps(result))
            self.assertLess(len(json.dumps(result)), 4096)

    def test_output_creation_fixed_protected_exclusive_and_bounded(self):
        metadata = {'mappingState':'MAPPED','selectedParentDirectory':True, **{key:{'readState':'OK','value':True} for key in ('memoryAvailable','memoryEnabledForChildren','groupType','directProcessesPresent')}, 'interfaces':{}}
        with patch.object(p, 'diagnostic', return_value=metadata), patch.object(p.os, 'open', side_effect=[9,10,11]) as opened, patch.object(p.os, 'fstat', return_value=types.SimpleNamespace(st_uid=0, st_mode=0o40700)), patch.object(p.os, 'close'), patch.object(p.os, 'fchmod'), patch.object(p.os, 'getresuid', return_value=(0,0,0), create=True), patch.object(p.os, 'write', side_effect=lambda fd, raw:len(raw)) as write:
            self.assertEqual(p.run('90e16c42-780a-4f70-bdb5-5d81242bc1be'), 0)
            self.assertEqual([call.args[0] for call in opened.call_args_list], ['/run/feedcode','job-claimed','cgroup-readonly.json'])
            for call in opened.call_args_list[1:]:
                self.assertTrue(call.args[1] & p.os.O_EXCL)
                self.assertTrue(call.args[1] & p.os.O_NOFOLLOW)
                self.assertEqual(call.args[2], 0o600)
                self.assertEqual(call.kwargs['dir_fd'],9)
            raw = write.call_args.args[1]
            self.assertLessEqual(len(raw),4096)
            self.assertEqual(json.loads(raw)['outcome'],'READ_ONLY_METADATA_COMPLETE')

    def test_nonroot_and_secret_guard_before_observation(self):
        with patch.object(p.sys, 'platform', 'linux'), patch.object(p.os, 'getresuid', return_value=(1,1,1), create=True), patch.object(p, 'run') as run:
            self.assertEqual(p.main(), 77)
            run.assert_not_called()
        with patch.object(p.sys, 'platform', 'linux'), patch.object(p.os, 'getresuid', return_value=(0,0,0), create=True), patch.object(p.os, 'getuid', return_value=0), patch.object(p.os, 'geteuid', return_value=0), patch.dict(p.os.environ, {'PRIVATE_TOKEN':'private'}, clear=True):
            self.assertEqual(p.root_guard(), 78)


if __name__ == '__main__':
    unittest.main()
