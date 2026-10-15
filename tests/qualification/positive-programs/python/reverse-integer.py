"""reverse-integer dsa-419-v1; algorithmic Python json-solve-v1."""
def solve_reverse_integer(data):
    value, sign, result = (abs(data['x']), -1 if data['x'] < 0 else 1, 0)
    while value:
        result = result * 10 + value % 10
        value //= 10
    result *= sign
    return result if -2147483648 <= result <= 2147483647 else 0

def solve(data):
    return solve_reverse_integer(data)
