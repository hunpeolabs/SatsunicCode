"""replace-elements-with-greatest-element-on-right-side dsa-004-v1; algorithmic Python json-solve-v1."""
def solve_replace_elements_with_greatest_element_on_right_side(data):
    values = data['values']
    result = [None] * len(values)
    maximum = None
    for index in range(len(values) - 1, -1, -1):
        result[index] = maximum
        maximum = values[index] if maximum is None else max(maximum, values[index])
    return result

def solve(data):
    return solve_replace_elements_with_greatest_element_on_right_side(data)
