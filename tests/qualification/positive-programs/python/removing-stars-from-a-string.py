"""removing-stars-from-a-string dsa-099-v1; algorithmic Python json-solve-v1."""
def solve_removing_stars_from_a_string(data):
    stack = []
    for c in data['text']:
        if c == '*':
            stack.pop()
        else:
            stack.append(c)
    return ''.join(stack)

def solve(data):
    return solve_removing_stars_from_a_string(data)
