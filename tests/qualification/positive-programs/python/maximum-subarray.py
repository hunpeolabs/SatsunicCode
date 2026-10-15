"""maximum-subarray dsa-362-v1; algorithmic Python json-solve-v1."""
def kadane(values):
    current = best = values[0]
    for value in values[1:]:
        current = max(value, current + value)
        best = max(best, current)
    return best

def solve_maximum_subarray(data):
    return kadane(data['values'])

def solve(data):
    return solve_maximum_subarray(data)
