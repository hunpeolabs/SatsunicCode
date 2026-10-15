"""task-scheduler dsa-219-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_task_scheduler(data):
    counts = Counter(data['tasks'])
    if not counts:
        return 0
    maximum = max(counts.values())
    return max(len(data['tasks']), (maximum - 1) * (data['cooldown'] + 1) + sum((c == maximum for c in counts.values())))

def solve(data):
    return solve_task_scheduler(data)
