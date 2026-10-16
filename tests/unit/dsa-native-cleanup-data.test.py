"""Mocked lifecycle tests only; never launches Chromium or a learner on host."""
import importlib.util
from pathlib import Path
import unittest
from unittest import mock
spec = importlib.util.spec_from_file_location('native_cleanup_data', Path(__file__).resolve().parents[2] / 'functions/runner/native/main.py')
native = importlib.util.module_from_spec(spec)
spec.loader.exec_module(native)
class NativeCleanupTests(unittest.TestCase):
    def test_cleanup_waits_for_asynchronous_descendants_after_parent_exit(self):
        clock = [0.0]
        process = mock.Mock(pid=123)
        process.poll.return_value = 0
        process.wait.return_value = 0
        with mock.patch.object(native, 'browser_pids', side_effect=[[456]] * 12 + [[], []]), \
             mock.patch.object(native.os, 'kill'), \
             mock.patch.object(native.os, 'waitpid', side_effect=ChildProcessError), \
             mock.patch.object(native.time, 'monotonic', side_effect=lambda: clock[0]), \
             mock.patch.object(native.time, 'sleep', side_effect=lambda n: clock.__setitem__(0, clock[0] + n)):
            native.cleanup(process)
        self.assertGreater(process.wait.call_count, 4)
        self.assertGreater(clock[0], 0)
        self.assertLessEqual(clock[0], 2)

    def test_cleanup_still_fails_closed_at_total_deadline(self):
        clock = [0.0]
        process = mock.Mock(pid=123)
        process.poll.return_value = 0
        process.wait.return_value = 0
        with mock.patch.object(native, 'browser_pids', return_value=[456]), \
             mock.patch.object(native.os, 'kill'), \
             mock.patch.object(native.os, 'waitpid', side_effect=ChildProcessError), \
             mock.patch.object(native.time, 'monotonic', side_effect=lambda: clock[0]), \
             mock.patch.object(native.time, 'sleep', side_effect=lambda n: clock.__setitem__(0, clock[0] + n)):
            with self.assertRaisesRegex(native.NativeFailure, 'CLEANUP_UNCONFIRMED'):
                native.cleanup(process)
        self.assertAlmostEqual(clock[0], 2)


if __name__ == '__main__': unittest.main()
