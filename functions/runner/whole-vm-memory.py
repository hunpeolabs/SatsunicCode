"""Explicit whole-VM policy; no delegated learner memory quota or OOM oracle.

Loaded only from an immutable, root-owned image manifest. VM allocation is
verified by the server against the provider receipt, never asserted by a child.
Privilege dropping and all non-memory limits remain in the supervisor.
"""
import json
import signal

POLICY = {"kind": "whole-vm-v1", "vcpus": 2, "providerMemoryMb": 4096,
          "learnerDedicatedMemoryBytes": None, "memoryVerdictAvailable": False}
PERFORMANCE_POLICY = {**POLICY, "vcpus": 4, "providerMemoryMb": 8192}


class WholeVmMemory:
    pass_fds = ()

    def __init__(self, policy):
        if type(policy) is not dict or json.dumps(policy, sort_keys=True) not in (
                json.dumps(POLICY, sort_keys=True), json.dumps(PERFORMANCE_POLICY, sort_keys=True)):
            raise ValueError("INVALID_WHOLE_VM_POLICY")

    def enter_child(self):
        # Intentionally no cgroup membership change for this explicit policy.
        # This is not a fallback when legacy cgroup delegation fails.
        pass

    def oom_killed(self):
        return False

    def ambiguous_exit(self, code):
        # SIGKILL alone cannot distinguish OOM, CPU enforcement or outside kill.
        return code == -signal.SIGKILL
