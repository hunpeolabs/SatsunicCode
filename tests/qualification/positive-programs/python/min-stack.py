"""min-stack dsa-097-v1; algorithmic Python json-solve-v1."""
def solve_min_stack(data):
    stack, result = ([], [])
    for op in data['operations']:
        action = op['op']
        if action == 'push':
            value = op['value']
            stack.append((value, min(value, stack[-1][1]) if stack else value))
            result.append(None)
        elif action == 'pop':
            result.append(stack.pop()[0] if stack else None)
        else:
            result.append(stack[-1][0 if action == 'top' else 1] if stack else None)
    return result

def solve(data):
    return solve_min_stack(data)
