"""plus-one dsa-399-v1; algorithmic Python json-solve-v1."""
def solve_plus_one(data):
    digits, carry = (data['digits'][:], 1)
    for i in range(len(digits) - 1, -1, -1):
        value = digits[i] + carry
        digits[i], carry = (value % 10, value // 10)
    return [1] + digits if carry else digits

def solve(data):
    return solve_plus_one(data)
