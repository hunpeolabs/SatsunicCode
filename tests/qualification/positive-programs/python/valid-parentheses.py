"""valid-parentheses dsa-094-v1; algorithmic Python json-solve-v1."""
def solve_valid_parentheses(data):
    stack = []
    match = {')': '(', ']': '[', '}': '{'}
    for c in data['text']:
        if c in '([{':
            stack.append(c)
        elif not stack or stack.pop() != match[c]:
            return False
    return not stack

def solve(data):
    return solve_valid_parentheses(data)
