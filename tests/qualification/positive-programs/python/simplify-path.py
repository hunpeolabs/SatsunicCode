"""simplify-path dsa-106-v1; algorithmic Python json-solve-v1."""
def solve_simplify_path(data):
    stack = []
    for part in data['path'].split('/'):
        if part == '..':
            if stack:
                stack.pop()
        elif part and part != '.':
            stack.append(part)
    return '/' + '/'.join(stack)

def solve(data):
    return solve_simplify_path(data)
