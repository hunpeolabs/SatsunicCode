"""minimize-maximum-of-array dsa-370-v1; algorithmic Python json-solve-v1."""
def solve_minimize_maximum_of_array(data):
    total = best = 0
    for i, value in enumerate(data['values'], 1):
        total += value
        best = max(best, (total + i - 1) // i)
    return best

def solve(data):
    return solve_minimize_maximum_of_array(data)
