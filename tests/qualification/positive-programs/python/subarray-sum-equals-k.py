"""subarray-sum-equals-k dsa-034-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_subarray_sum_equals_k(data):
    seen, total, count = (Counter({0: 1}), 0, 0)
    for value in data['values']:
        total += value
        count += seen[total - data['k']]
        seen[total] += 1
    return count

def solve(data):
    return solve_subarray_sum_equals_k(data)
