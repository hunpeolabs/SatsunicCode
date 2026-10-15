"""arranging-coins dsa-116-v1; algorithmic Python json-solve-v1."""
from math import isqrt

def solve_arranging_coins(data):
    return (isqrt(8 * data['coins'] + 1) - 1) // 2

def solve(data):
    return solve_arranging_coins(data)
