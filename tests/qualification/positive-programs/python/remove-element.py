"""remove-element dsa-011-v1; algorithmic Python json-solve-v1."""
def solve_remove_element(data):
    return [value for value in data['values'] if value != data['remove']]

def solve(data):
    return solve_remove_element(data)
