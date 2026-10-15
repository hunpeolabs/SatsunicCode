"""longest-palindromic-subsequence dsa-337-v1; algorithmic Python json-solve-v1."""
def lcs(a, b):
    previous = [0] * (len(b) + 1)
    for char in a:
        following = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            following[j] = previous[j - 1] + 1 if char == b[j - 1] else max(previous[j], following[j - 1])
        previous = following
    return previous[-1]

def solve_longest_palindromic_subsequence(data):
    return lcs(data['text'], data['text'][::-1])

def solve(data):
    return solve_longest_palindromic_subsequence(data)
