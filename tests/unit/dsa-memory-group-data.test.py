"""Data/descriptor checks only. No learner, cgroup mutation or root supervisor."""
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch, Mock

source = Path(__file__).resolve().parents[2] / "functions/runner/memory-group.py"
spec = importlib.util.spec_from_file_location("feedcode_memory_data_only", source)
memory = importlib.util.module_from_spec(spec)
spec.loader.exec_module(memory)


class MemoryGroupData(unittest.TestCase):
    def test_fixed_group_budget_and_event_parser(self):
        self.assertEqual(memory.LEARNER_MEMORY_BYTES, 512 * 1024 * 1024)
        self.assertEqual(memory.parse_memory_events("low 0\nhigh 0\nmax 5\noom 1\noom_kill 1\n" )["oom_kill"], 1)
        for raw in ("oom_kill -1", "oom_kill nope", "oom_kill 0\noom_kill 1", "oom 1", "oom_kill 1 extra"):
            with self.assertRaises(RuntimeError): memory.parse_memory_events(raw)

    def test_non_linux_guard_precedes_any_group_write(self):
        with patch.object(memory.sys, "platform", "darwin"), patch.object(memory.Path, "mkdir") as mkdir:
            with self.assertRaisesRegex(RuntimeError, "MEMORY_CGROUP_UNAVAILABLE"): memory.LearnerMemoryGroup()
            mkdir.assert_not_called()

    def test_child_enters_before_privilege_drop_and_closes_descriptor(self):
        group = object.__new__(memory.LearnerMemoryGroup)
        group.fd = 123
        group._write = Mock()
        with patch.object(memory.os, "geteuid", return_value=0), patch.object(memory.os, "getpid", return_value=999), \
                patch.object(memory.os, "close") as close:
            group.enter_child()
            group._write.assert_called_once_with("cgroup.procs", "999")
            close.assert_called_once_with(123)
        group._write.reset_mock()
        with patch.object(memory.os, "geteuid", return_value=65534):
            with self.assertRaisesRegex(RuntimeError, "MEMORY_CGROUP_UNAVAILABLE"): group.enter_child()
            group._write.assert_not_called()

    def test_group_oom_events_use_baseline_not_nonzero_history(self):
        group = object.__new__(memory.LearnerMemoryGroup)
        group.initial_oom = 3
        group._read = Mock(return_value="oom_kill 3")
        self.assertFalse(group.oom_killed())
        group._read.return_value = "oom_kill 4"
        self.assertTrue(group.oom_killed())


if __name__ == "__main__": unittest.main()
