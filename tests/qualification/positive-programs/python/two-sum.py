"""two-sum dsa-007-v1; algorithmic Python json-solve-v1."""
def solve_two_sum(data):
    first = {}
    best = None
    for right, value in enumerate(data['values']):
        left = first.get(data['target'] - value)
        if left is not None:
            pair = [left, right]
            if best is None or pair < best:
                best = pair
        first.setdefault(value, right)
    return best

def solve(data):
    return solve_two_sum(data)
