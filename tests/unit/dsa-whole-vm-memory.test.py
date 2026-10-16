"""Pure policy and classification tests; no learner execution on the host."""
import importlib.util
from pathlib import Path
import signal
import unittest
import tempfile
import hashlib
import json
from unittest import mock

ROOT = Path(__file__).resolve().parents[2] / 'functions/runner'
def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), ROOT / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module
memory = load('whole-vm-memory')
supervisor = load('supervisor')

class WholeVmTests(unittest.TestCase):
    def test_no_delegation_or_dedicated_memory_claim(self):
        policy = memory.WholeVmMemory(dict(memory.POLICY))
        self.assertEqual(supervisor.memory_pass_fds(policy), ())
        self.assertFalse(policy.oom_killed())
        self.assertIsNone(policy.enter_child())

    def test_accepts_exact_performance_allocation_without_oom_claim(self):
        policy = memory.WholeVmMemory(memory.PERFORMANCE_POLICY)
        self.assertFalse(policy.oom_killed())
        self.assertEqual(supervisor.memory_pass_fds(policy), ())

    def test_rejects_mixed_and_unknown_resource_policy(self):
        for change in ({'vcpus': 1}, {'vcpus': 4}, {'providerMemoryMb': 8192}, {'providerMemoryMb': 2048}, {'memoryVerdictAvailable': True},
                       {'learnerDedicatedMemoryBytes': 536870912}, {'kind': 'fallback'}, {'extra': True}, {'memoryVerdictAvailable': 0}):
            with self.assertRaises(ValueError):
                memory.WholeVmMemory({**memory.POLICY, **change})
        with self.assertRaises(ValueError):
            memory.WholeVmMemory(None)

    def test_sigkill_is_infra_not_memory_or_learner_error(self):
        policy = memory.WholeVmMemory(memory.POLICY)
        with self.assertRaisesRegex(supervisor.SupervisorFailure, 'UNKNOWN_CHILD_KILL'):
            supervisor.check_child_exit(policy, -signal.SIGKILL)
        for code in (0, 1, 137, -signal.SIGTERM, -signal.SIGSEGV):
            supervisor.check_child_exit(policy, code)

    def test_manifest_policy_is_verified_before_any_child(self):
        module_bytes = (ROOT / 'whole-vm-memory.py').read_bytes()
        for change, expected_error in (({}, None), ({'vcpus': 4, 'providerMemoryMb': 8192}, None), ({'memoryVerdictAvailable': True}, 'INVALID_RESOURCE_POLICY'),
                                       ({'kind': 'cgroup-fallback'}, 'INVALID_RESOURCE_POLICY')):
            with tempfile.TemporaryDirectory() as temporary:
                image_root = Path(temporary)
                (image_root / 'whole-vm-memory.py').write_bytes(module_bytes)
                (image_root / 'runtime-manifest.json').write_text(json.dumps({
                    'resourcePolicy': {**memory.POLICY, **change},
                    'assets': {'whole-vm-memory.py': hashlib.sha256(module_bytes).hexdigest()}}))
                with mock.patch.object(supervisor, 'ROOT', image_root), mock.patch.object(supervisor, '_MEMORY_GROUP', None), \
                     mock.patch.object(supervisor, 'require_linux_root'), mock.patch.object(supervisor, 'require_asset') as guard, \
                     mock.patch.object(supervisor.subprocess, 'Popen', side_effect=AssertionError('HOST_SPAWN_FORBIDDEN')):
                    if expected_error:
                        with self.assertRaisesRegex(supervisor.SupervisorFailure, expected_error):
                            supervisor.learner_memory_group()
                    else:
                        policy = supervisor.learner_memory_group()
                        self.assertEqual(supervisor.memory_pass_fds(policy), ())
                        self.assertIs(policy, supervisor.learner_memory_group())
                    guard.assert_any_call(image_root / 'runtime-manifest.json')
                    guard.assert_any_call(image_root / 'whole-vm-memory.py')

    def test_corrupt_image_module_is_rejected_before_import(self):
        with tempfile.TemporaryDirectory() as temporary:
            image_root = Path(temporary)
            (image_root / 'whole-vm-memory.py').write_text('raise AssertionError("MUST_NOT_IMPORT")')
            (image_root / 'runtime-manifest.json').write_text(json.dumps({
                'resourcePolicy': memory.POLICY, 'assets': {'whole-vm-memory.py': 'a' * 64}}))
            with mock.patch.object(supervisor, 'ROOT', image_root), mock.patch.object(supervisor, '_MEMORY_GROUP', None), \
                 mock.patch.object(supervisor, 'require_linux_root'), mock.patch.object(supervisor, 'require_asset'), \
                 mock.patch.object(supervisor.importlib.util, 'spec_from_file_location') as loader:
                with self.assertRaisesRegex(supervisor.SupervisorFailure, 'UNQUALIFIED_RUNTIME_IMAGE'):
                    supervisor.learner_memory_group()
                loader.assert_not_called()

    def test_legacy_kernel_oom_remains_classifiable(self):
        class Legacy:
            fd = 42
            def oom_killed(self): return True
        self.assertEqual(supervisor.memory_pass_fds(Legacy()), (42,))
        with self.assertRaisesRegex(supervisor.SupervisorFailure, 'MEMORY_LIMIT'):
            supervisor.check_child_exit(Legacy(), -signal.SIGKILL)

if __name__ == '__main__': unittest.main()
