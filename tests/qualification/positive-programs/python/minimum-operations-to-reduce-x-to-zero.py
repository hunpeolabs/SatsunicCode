"""minimum-operations-to-reduce-x-to-zero dsa-091-v1; algorithmic Python json-solve-v1."""
def solve_minimum_operations_to_reduce_x_to_zero(data):
    a = data['values']
    target = sum(a) - data['x']
    if target < 0:
        return -1
    left = total = 0
    best = 0 if target == 0 else -1
    for right, value in enumerate(a):
        total += value
        while total > target:
            total -= a[left]
            left += 1
        if total == target:
            best = max(best, right - left + 1)
    return len(a) - best if best >= 0 else -1

def solve(data):
    return solve_minimum_operations_to_reduce_x_to_zero(data)
