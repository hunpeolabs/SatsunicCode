"""combinations dsa-235-v1; algorithmic Python json-solve-v1."""
from itertools import combinations

def solve_combinations(data):
    return [list(row) for row in combinations(range(1, data['n'] + 1), data['k'])]

def solve(data):
    return solve_combinations(data)
