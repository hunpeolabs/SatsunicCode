"""Owned metadata tests only; never writes host cgroups or starts a child."""
import importlib.util
import pathlib
import types
import unittest
from unittest.mock import patch, MagicMock

path = pathlib.Path(__file__).parents[2] / 'functions/runner/qualification-bootstrap-probe.py'
spec = importlib.util.spec_from_file_location('probe', path)
probe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(probe)


class BootstrapProbeTests(unittest.TestCase):
    def test_source_ascii_bounded_no_subprocess_network_or_learner(self):
        raw = path.read_bytes()
        self.assertLessEqual(len(raw), 16384)
        raw.decode('ascii')
        self.assertNotIn(b'import subprocess', raw)
        self.assertNotIn(b'import socket', raw)
        self.assertNotIn(b'enter_child(', raw)

    def test_nonlinux_guard(self):
        with patch.object(probe.sys, 'platform', 'owned-nonlinux'):
            self.assertEqual(probe.root_guard(), 77)

    def test_nonroot_guard_before_metadata(self):
        with patch.object(probe.sys, 'platform', 'linux'), patch.object(probe.os, 'getresuid', return_value=(1, 1, 1), create=True), patch.object(probe, 'run') as run:
            self.assertEqual(probe.main(), 77)
            run.assert_not_called()

    def test_secret_environment_fails_without_copy(self):
        with patch.object(probe.sys, 'platform', 'linux'), patch.object(probe.os, 'getresuid', return_value=(0, 0, 0), create=True), patch.object(probe.os, 'getuid', return_value=0), patch.object(probe.os, 'geteuid', return_value=0), patch.dict(probe.os.environ, {'OWNED_TOKEN': 'private-owned-value'}, clear=True):
            self.assertEqual(probe.root_guard(), 78)

    def test_root_guard(self):
        with patch.object(probe.sys, 'platform', 'linux'), patch.object(probe.os, 'getresuid', return_value=(0, 0, 0), create=True), patch.object(probe.os, 'getuid', return_value=0), patch.object(probe.os, 'geteuid', return_value=0), patch.dict(probe.os.environ, {}, clear=True):
            self.assertEqual(probe.root_guard(), 0)

    def test_invalid_nonce_never_runs(self):
        with patch.object(probe, 'root_guard', return_value=0), patch.object(probe.sys, 'argv', ['-c', 'not-uuid']), patch.object(probe, 'run') as run:
            self.assertEqual(probe.main(), 78)
            run.assert_not_called()

    def test_package_status_only_fixed_sudo(self):
        with patch.object(probe, 'read_fixed', return_value=b'Package: sudo\nStatus: install ok installed\n\nPackage: other\nStatus: deinstall ok config-files'):
            self.assertTrue(probe.sudo_package())
        with patch.object(probe, 'read_fixed', return_value=b'Package: other\nStatus: install ok installed'):
            self.assertFalse(probe.sudo_package())

    def test_invalid_module_never_executes(self):
        with patch.object(probe, 'read_fixed', return_value=b'private-invalid-owned-module'), patch.object(probe, 'exec', create=True) as execute:
            self.assertFalse(probe.empty_group()['created'])
            execute.assert_not_called()

    def partial_group(self, occupied=False):
        owned = MagicMock()
        owned.name = 'feedcode-learner-' + 'a' * 32
        owned.lstat.return_value = types.SimpleNamespace(st_mode=0o40755, st_uid=0, st_dev=1, st_ino=2)
        owned.resolve.return_value.is_relative_to.return_value = True
        (owned / 'cgroup.procs').read_text.return_value = '123' if occupied else ''
        class Group:
            def __init__(self):
                self.path = owned
                self.fd = 42
                raise RuntimeError('owned-constructor-failure')
            def _read(self, name):
                return '123' if occupied else ''
        return owned, Group

    def test_partial_constructor_retains_owned_cleanup(self):
        owned, group = self.partial_group()
        occupied = False
        def populate(_code, namespace):
            namespace['LearnerMemoryGroup'] = group
        with patch.object(probe, 'cgroup_metadata', return_value=(True, True)), patch.object(probe, 'read_fixed', side_effect=lambda path, limit: b'fixed' if path is probe.MEMORY else (b'123' if occupied else b'')), patch.object(probe.hashlib, 'sha256') as digest, patch.object(probe, 'exec', side_effect=populate, create=True), patch.object(probe.os, 'close') as close, patch.object(probe.os, 'fstat', return_value=owned.lstat.return_value):
            digest.return_value.hexdigest.return_value = probe.MEMORY_SHA
            result = probe.empty_group()
            self.assertTrue(result['created'])
            self.assertTrue(result['removed'])
            self.assertFalse(result['configured'])
            owned.rmdir.assert_called_once()
            close.assert_called_once_with(42)

    def test_nonempty_partial_group_not_removed(self):
        owned, group = self.partial_group(True)
        occupied = True
        def populate(_code, namespace):
            namespace['LearnerMemoryGroup'] = group
        with patch.object(probe, 'cgroup_metadata', return_value=(True, True)), patch.object(probe, 'read_fixed', side_effect=lambda path, limit: b'fixed' if path is probe.MEMORY else (b'123' if occupied else b'')), patch.object(probe.hashlib, 'sha256') as digest, patch.object(probe, 'exec', side_effect=populate, create=True), patch.object(probe.os, 'close'), patch.object(probe.os, 'fstat', return_value=owned.lstat.return_value):
            digest.return_value.hexdigest.return_value = probe.MEMORY_SHA
            self.assertFalse(probe.empty_group()['removed'])
            owned.rmdir.assert_not_called()


    def test_missing_controller_is_explicit_and_never_constructs_group(self):
        with patch.object(probe, 'cgroup_metadata', return_value=(True, False)), patch.object(probe, 'read_fixed') as read:
            result = probe.empty_group()
            self.assertTrue(result['membershipValid'])
            self.assertFalse(result['memoryControllerEnabled'])
            self.assertEqual(result['failure'], 'MEMORY_CONTROLLER_UNAVAILABLE')
            read.assert_not_called()


    def test_preexisting_group_without_fd_never_removed(self):
        owned, _ = self.partial_group()
        class Existing:
            def __init__(self):
                self.path = owned
                raise FileExistsError('owned-EEXIST')
        def populate(_code, namespace):
            namespace['LearnerMemoryGroup'] = Existing
        with patch.object(probe, 'cgroup_metadata', return_value=(True, True)), patch.object(probe, 'read_fixed', return_value=b'fixed'), patch.object(probe.hashlib, 'sha256') as digest, patch.object(probe, 'exec', side_effect=populate, create=True):
            digest.return_value.hexdigest.return_value = probe.MEMORY_SHA
            result = probe.empty_group()
            self.assertFalse(result['removed'])
            self.assertEqual(result['failure'], 'GROUP_CLEANUP_UNCERTAIN')
            owned.rmdir.assert_not_called()

    def test_fd_inode_mismatch_never_removes_path(self):
        owned, group = self.partial_group()
        def populate(_code, namespace):
            namespace['LearnerMemoryGroup'] = group
        foreign = types.SimpleNamespace(st_mode=0o40755, st_uid=0, st_dev=1, st_ino=999)
        with patch.object(probe, 'cgroup_metadata', return_value=(True, True)), patch.object(probe, 'read_fixed', return_value=b'fixed'), patch.object(probe.hashlib, 'sha256') as digest, patch.object(probe, 'exec', side_effect=populate, create=True), patch.object(probe.os, 'close'), patch.object(probe.os, 'fstat', return_value=foreign):
            digest.return_value.hexdigest.return_value = probe.MEMORY_SHA
            self.assertFalse(probe.empty_group()['removed'])
            owned.rmdir.assert_not_called()


if __name__ == '__main__':
    unittest.main()
