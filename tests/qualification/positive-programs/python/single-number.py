"""single-number dsa-411-v1; algorithmic Python json-solve-v1."""
def solve_single_number(data):
    result = 0
    for value in data['values']:
        result ^= value
    return result

def solve(data):
    return solve_single_number(data)
