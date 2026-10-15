"""greatest-common-divisor-of-strings dsa-390-v1; algorithmic Python json-solve-v1."""
from math import gcd

def solve_greatest_common_divisor_of_strings(data):
    a, b = (data['a'], data['b'])
    return a[:gcd(len(a), len(b))] if a + b == b + a else ''

def solve(data):
    return solve_greatest_common_divisor_of_strings(data)
