"""unique-paths dsa-334-v1; algorithmic Python json-solve-v1."""
from math import comb

def solve_unique_paths(data):
    return str(comb(data['rows'] + data['columns'] - 2, data['rows'] - 1))

def solve(data):
    return solve_unique_paths(data)
