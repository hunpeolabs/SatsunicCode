"""find-all-numbers-disappeared-in-an-array dsa-019-v1; algorithmic Python json-solve-v1."""
def solve_find_all_numbers_disappeared_in_an_array(data):
    values = data['values']
    present = set(values)
    return [value for value in range(1, len(values) + 1) if value not in present]

def solve(data):
    return solve_find_all_numbers_disappeared_in_an_array(data)
