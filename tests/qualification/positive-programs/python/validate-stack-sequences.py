"""validate-stack-sequences dsa-100-v1; algorithmic Python json-solve-v1."""
def solve_validate_stack_sequences(data):
    stack, cursor = ([], 0)
    popped = data['popped']
    for value in data['pushed']:
        stack.append(value)
        while stack and cursor < len(popped) and (stack[-1] == popped[cursor]):
            stack.pop()
            cursor += 1
    return cursor == len(popped)

def solve(data):
    return solve_validate_stack_sequences(data)
