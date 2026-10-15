"""search-insert-position dsa-114-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left

def solve_search_insert_position(data):
    return bisect_left(data['values'], data['target'])

def solve(data):
    return solve_search_insert_position(data)
