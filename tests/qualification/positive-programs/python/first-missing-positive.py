"""first-missing-positive dsa-051-v1; algorithmic Python json-solve-v1."""
def solve_first_missing_positive(data):
    positive = set(data['values'])
    missing = 1
    while missing in positive:
        missing += 1
    return missing

def solve(data):
    return solve_first_missing_positive(data)
