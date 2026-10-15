"""remove-k-digits dsa-108-v1; algorithmic Python json-solve-v1."""
def solve_remove_k_digits(data):
    stack, k = ([], data['k'])
    for digit in data['digits']:
        while k and stack and (stack[-1] > digit):
            stack.pop()
            k -= 1
        stack.append(digit)
    if k:
        del stack[-k:]
    return ''.join(stack).lstrip('0') or '0'

def solve(data):
    return solve_remove_k_digits(data)
