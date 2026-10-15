"""maximum-sum-circular-subarray dsa-363-v1; algorithmic Python json-solve-v1."""
def kadane(values):
    current = best = values[0]
    for value in values[1:]:
        current = max(value, current + value)
        best = max(best, current)
    return best

def solve_maximum_sum_circular_subarray(data):
    a = data['values']
    maximum, minimum, total = (kadane(a), -kadane([-v for v in a]), sum(a))
    return maximum if minimum == total else max(maximum, total - minimum)

def solve(data):
    return solve_maximum_sum_circular_subarray(data)
