"""maximum-alternating-subsequence-sum dsa-348-v1; algorithmic Python json-solve-v1."""
def solve_maximum_alternating_subsequence_sum(data):
    odd, even = (float('-inf'), 0)
    for value in data['values']:
        odd, even = (max(odd, even + value), max(even, odd - value))
    return max(0, odd, even)

def solve(data):
    return solve_maximum_alternating_subsequence_sum(data)
