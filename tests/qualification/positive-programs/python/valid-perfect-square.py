"""valid-perfect-square dsa-118-v1; algorithmic Python json-solve-v1."""
from math import isqrt

def solve_valid_perfect_square(data):
    root = isqrt(data['value'])
    return root * root == data['value']

def solve(data):
    return solve_valid_perfect_square(data)
