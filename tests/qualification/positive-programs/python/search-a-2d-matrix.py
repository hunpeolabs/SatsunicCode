"""search-a-2d-matrix dsa-124-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left

def solve_search_a_2d_matrix(data):
    a = [v for row in data['matrix'] for v in row]
    i = bisect_left(a, data['target'])
    return i < len(a) and a[i] == data['target']

def solve(data):
    return solve_search_a_2d_matrix(data)
