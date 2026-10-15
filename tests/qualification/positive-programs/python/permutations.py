"""permutations dsa-236-v1; algorithmic Python json-solve-v1."""
from itertools import permutations

def solve_permutations(data):
    return [list(row) for row in permutations(data['values'])]

def solve(data):
    return solve_permutations(data)
