"""add-to-array-form-of-integer dsa-417-v1; algorithmic Python json-solve-v1."""
def solve_add_to_array_form_of_integer(data):
    a, b, result, carry = (data['digits'], data['k'], [], 0)
    i, j = (len(a) - 1, len(b) - 1)
    while i >= 0 or j >= 0 or carry:
        total = carry + (a[i] if i >= 0 else 0) + (int(b[j]) if j >= 0 else 0)
        result.append(total % 10)
        carry = total // 10
        i -= 1
        j -= 1
    return result[::-1]

def solve(data):
    return solve_add_to_array_form_of_integer(data)
