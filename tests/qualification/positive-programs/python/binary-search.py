"""binary-search dsa-113-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left

def solve_binary_search(data):
    a, target = (data['values'], data['target'])
    i = bisect_left(a, target)
    return i if i < len(a) and a[i] == target else -1

def solve(data):
    return solve_binary_search(data)
