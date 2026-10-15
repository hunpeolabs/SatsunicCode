"""minimum-size-subarray-sum dsa-089-v1; algorithmic Python json-solve-v1."""
def solve_minimum_size_subarray_sum(data):
    a, target = (data['values'], data['target'])
    left = total = 0
    best = len(a) + 1
    for right, value in enumerate(a):
        total += value
        while total >= target:
            best = min(best, right - left + 1)
            total -= a[left]
            left += 1
    return best if best <= len(a) else 0

def solve(data):
    return solve_minimum_size_subarray_sum(data)
