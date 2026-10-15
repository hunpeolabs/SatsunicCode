"""multiply-strings dsa-406-v1; algorithmic Python json-solve-v1."""
def solve_multiply_strings(data):
    a, b = (data['a'], data['b'])
    digits = [0] * (len(a) + len(b))
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            digits[i + j + 1] += int(x) * int(y)
    for i in range(len(digits) - 1, 0, -1):
        digits[i - 1] += digits[i] // 10
        digits[i] %= 10
    return ''.join(map(str, digits)).lstrip('0') or '0'

def solve(data):
    return solve_multiply_strings(data)
