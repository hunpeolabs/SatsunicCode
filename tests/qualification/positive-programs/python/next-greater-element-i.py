"""next-greater-element-i dsa-016-v1; algorithmic Python json-solve-v1."""
def solve_next_greater_element_i(data):
    stack, following = ([], {})
    for value in data['values']:
        while stack and stack[-1] < value:
            following[stack.pop()] = value
        stack.append(value)
    return [following.get(value) for value in data['queries']]

def solve(data):
    return solve_next_greater_element_i(data)
