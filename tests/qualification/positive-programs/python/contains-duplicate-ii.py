"""contains-duplicate-ii dsa-080-v1; algorithmic Python json-solve-v1."""
def solve_contains_duplicate_ii(data):
    last = {}
    for i, value in enumerate(data['values']):
        if value in last and i - last[value] <= data['k']:
            return True
        last[value] = i
    return False

def solve(data):
    return solve_contains_duplicate_ii(data)
