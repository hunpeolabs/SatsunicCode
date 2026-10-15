"""132-pattern dsa-110-v1; algorithmic Python json-solve-v1."""
def solve_132_pattern(data):
    stack, middle = ([], float('-inf'))
    for value in reversed(data['values']):
        if value < middle:
            return True
        while stack and stack[-1] < value:
            middle = stack.pop()
        stack.append(value)
    return False

def solve(data):
    return solve_132_pattern(data)
