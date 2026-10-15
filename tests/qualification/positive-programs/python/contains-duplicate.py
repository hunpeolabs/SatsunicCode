"""contains-duplicate dsa-001-v1; algorithmic Python json-solve-v1."""
def solve_contains_duplicate(data):
    return len(set(data['values'])) != len(data['values'])

def solve(data):
    return solve_contains_duplicate(data)
