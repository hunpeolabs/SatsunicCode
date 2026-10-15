"""palindrome-number dsa-400-v1; algorithmic Python json-solve-v1."""
def solve_palindrome_number(data):
    value = data['number']
    if value < 0 or (value != 0 and value % 10 == 0):
        return False
    reversed_half = 0
    while value > reversed_half:
        reversed_half = reversed_half * 10 + value % 10
        value //= 10
    return value == reversed_half or value == reversed_half // 10

def solve(data):
    return solve_palindrome_number(data)
