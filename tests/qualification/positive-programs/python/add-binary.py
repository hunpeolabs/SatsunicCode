"""add-binary dsa-420-v1; algorithmic Python json-solve-v1."""
def solve_add_binary(data):
    a, b, result, carry = (data['a'], data['b'], [], 0)
    i, j = (len(a) - 1, len(b) - 1)
    while i >= 0 or j >= 0 or carry:
        total = carry + (int(a[i]) if i >= 0 else 0) + (int(b[j]) if j >= 0 else 0)
        result.append(str(total % 2))
        carry = total // 2
        i -= 1
        j -= 1
    return ''.join(reversed(result))

def solve(data):
    return solve_add_binary(data)
