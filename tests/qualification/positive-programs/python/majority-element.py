"""majority-element dsa-015-v1; algorithmic Python json-solve-v1."""
def solve_majority_element(data):
    values = data['values']
    candidate, balance = (None, 0)
    for value in values:
        if balance == 0:
            candidate = value
        balance += 1 if value == candidate else -1
    return candidate if values.count(candidate) > len(values) / 2 else None

def solve(data):
    return solve_majority_element(data)
