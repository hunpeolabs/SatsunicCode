"""interleaving-string dsa-342-v1; algorithmic Python json-solve-v1."""
def solve_interleaving_string(data):
    a, b, text = (data['a'], data['b'], data['text'])
    if len(a) + len(b) != len(text):
        return False
    dp = [True] + [False] * len(b)
    for i in range(len(a) + 1):
        for j in range(len(b) + 1):
            if i or j:
                dp[j] = i > 0 and dp[j] and (a[i - 1] == text[i + j - 1]) or (j > 0 and dp[j - 1] and (b[j - 1] == text[i + j - 1]))
    return dp[-1]

def solve(data):
    return solve_interleaving_string(data)
