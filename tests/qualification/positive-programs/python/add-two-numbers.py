"""add-two-numbers dsa-152-v1; algorithmic Python json-solve-v1."""
def solve_add_two_numbers(data):
    a, b, carry, result = (data['a'], data['b'], 0, [])
    for i in range(max(len(a), len(b))):
        total = carry + (a[i] if i < len(a) else 0) + (b[i] if i < len(b) else 0)
        result.append(total % 10)
        carry = total // 10
    if carry:
        result.append(carry)
    return result

def solve(data):
    return solve_add_two_numbers(data)
