"""largest-number dsa-043-v1; algorithmic Python json-solve-v1."""
from functools import cmp_to_key

def solve_largest_number(data):

    def compare(left, right):
        return -1 if left + right > right + left else 1 if left + right < right + left else 0
    result = ''.join(sorted(map(str, data['values']), key=cmp_to_key(compare)))
    return '0' if result.startswith('0') else result

def solve(data):
    return solve_largest_number(data)
