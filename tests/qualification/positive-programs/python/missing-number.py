"""missing-number dsa-415-v1; algorithmic Python json-solve-v1."""
def solve_missing_number(data):
    missing = len(data['values'])
    for i, value in enumerate(data['values']):
        missing ^= i ^ value
    return missing

def solve(data):
    return solve_missing_number(data)
