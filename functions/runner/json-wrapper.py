"""Executed only as the unprivileged learner child inside the qualified Vercel Sandbox."""
import json
import runpy
import sys
import os

if sys.platform != "linux" or os.geteuid() != 65534:
    raise SystemExit("REMOTE_LEARNER_PROCESS_REQUIRED")

data = json.loads(sys.stdin.buffer.read(262145).decode("utf-8", "strict"))
namespace = runpy.run_path(sys.argv[1])
result = namespace["solve"](data)
sys.stdout.write(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")))
