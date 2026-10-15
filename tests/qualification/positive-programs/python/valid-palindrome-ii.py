"""valid-palindrome-ii dsa-062-v1; algorithmic Python json-solve-v1."""
def solve_valid_palindrome_ii(data):
    text = data['text']
    i, j = (0, len(text) - 1)
    while i < j:
        if text[i] != text[j]:
            a, b = (text[i + 1:j + 1], text[i:j])
            return a == a[::-1] or b == b[::-1]
        i += 1
        j -= 1
    return True

def solve(data):
    return solve_valid_palindrome_ii(data)
