"""Root-only cgroup v2 learner limit. No fallback to per-process address space.

Requires a provider-delegated current cgroup with memory already enabled. Never
enables controllers or changes an ancestor/foreign group's limits. Qualification
must prove delegation and OOM behavior on the exact immutable sandbox image.
"""
import os
from pathlib import Path
import stat
import sys
import uuid

LEARNER_MEMORY_BYTES = 536_870_912


def parse_memory_events(raw):
    result = {}
    for line in raw.splitlines():
        pieces = line.split()
        if len(pieces) != 2 or pieces[0] in result or not pieces[1].isdigit():
            raise RuntimeError("INVALID_MEMORY_EVENTS")
        result[pieces[0]] = int(pieces[1])
    if "oom_kill" not in result:
        raise RuntimeError("INVALID_MEMORY_EVENTS")
    return result


class LearnerMemoryGroup:
    def __init__(self):
        if sys.platform != "linux" or os.geteuid() != 0:
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        # A root-owned one-use job marker is created before any learner child.
        marker = Path("/run/feedcode/job-claimed").lstat()
        if not stat.S_ISREG(marker.st_mode) or marker.st_uid != 0 or marker.st_mode & 0o077:
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        memberships = [line[3:] for line in Path("/proc/self/cgroup").read_text().splitlines() if line.startswith("0::")]
        if len(memberships) != 1 or not memberships[0].startswith("/") or ".." in memberships[0].split("/"):
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        mount = Path("/sys/fs/cgroup")
        parent = mount / memberships[0].lstrip("/")
        if parent.is_symlink() or not parent.resolve().is_relative_to(mount.resolve()) or \
                "memory" not in (parent / "cgroup.subtree_control").read_text().split():
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        self.path = parent / ("feedcode-learner-" + uuid.uuid4().hex)
        self.path.mkdir(mode=0o755)
        self.fd = os.open(self.path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_CLOEXEC)
        info = os.fstat(self.fd)
        if info.st_uid != 0 or info.st_mode & 0o022:
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        for name, value in (("memory.max", str(LEARNER_MEMORY_BYTES)), ("memory.swap.max", "0"), ("memory.oom.group", "1")):
            self._write(name, value)
            if self._read(name).strip() != value:
                raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        self.initial_oom = parse_memory_events(self._read("memory.events"))["oom_kill"]

    def _write(self, name, value):
        fd = os.open(name, os.O_WRONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=self.fd)
        try:
            raw = value.encode("ascii")
            if os.write(fd, raw) != len(raw):
                raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        finally:
            os.close(fd)

    def _read(self, name):
        fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC, dir_fd=self.fd)
        try:
            raw = os.read(fd, 4097)
            if len(raw) > 4096:
                raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
            return raw.decode("ascii", "strict")
        finally:
            os.close(fd)

    def enter_child(self):
        # Must run BEFORE privilege drop/exec; all descendants inherit membership.
        if os.geteuid() != 0:
            raise RuntimeError("MEMORY_CGROUP_UNAVAILABLE")
        self._write("cgroup.procs", str(os.getpid()))
        os.close(self.fd)  # Root group descriptor is never exposed to the learner.

    def oom_killed(self):
        return parse_memory_events(self._read("memory.events"))["oom_kill"] > self.initial_oom
