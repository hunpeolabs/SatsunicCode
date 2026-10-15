"""valid-palindrome dsa-061-v1; algorithmic Python json-solve-v1."""
def solve_valid_palindrome(data):
    text = ''.join((c.lower() for c in data['text'] if c.isalnum()))
    return text == text[::-1]

def solve(data):
    return solve_valid_palindrome(data)
