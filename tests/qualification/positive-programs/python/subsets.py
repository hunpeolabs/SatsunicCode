"""subsets dsa-233-v1; algorithmic Python json-solve-v1."""
from itertools import combinations

def solve_subsets(data):
    values = sorted(data['values'])
    return [list(row) for size in range(len(values) + 1) for row in combinations(values, size)]

def solve(data):
    return solve_subsets(data)
