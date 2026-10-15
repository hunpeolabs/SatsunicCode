"""target-sum dsa-341-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_target_sum(data):
    counts = {0: 1}
    for value in data['values']:
        following = defaultdict(int)
        for total, count in counts.items():
            following[total + value] += count
            following[total - value] += count
        counts = following
    return str(counts.get(data['target'], 0))

def solve(data):
    return solve_target_sum(data)
