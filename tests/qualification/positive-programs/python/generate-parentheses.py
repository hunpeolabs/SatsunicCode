"""generate-parentheses dsa-101-v1; algorithmic Python json-solve-v1."""
def solve_generate_parentheses(data):
    n, result = (data['pairs'], [])

    def visit(prefix, left, right):
        if len(prefix) == 2 * n:
            result.append(prefix)
            return
        if left < n:
            visit(prefix + '(', left + 1, right)
        if right < left:
            visit(prefix + ')', left, right + 1)
    visit('', 0, 0)
    return result

def solve(data):
    return solve_generate_parentheses(data)
