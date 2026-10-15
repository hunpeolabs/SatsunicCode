"""find-pivot-index dsa-017-v2; algorithmic Python json-solve-v1."""
def solve_find_pivot_index(data):
    values = data['values']
    total, left = (sum(values), 0)
    for index, value in enumerate(values):
        if left == total - left - value:
            return index
        left += value
    return -1

def solve(data):
    return solve_find_pivot_index(data)
