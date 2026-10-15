"""valid-anagram dsa-002-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_valid_anagram(data):
    return Counter(data['a']) == Counter(data['b'])

def solve(data):
    return solve_valid_anagram(data)
