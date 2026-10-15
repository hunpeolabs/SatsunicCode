"""regular-expression-matching dsa-354-v1; algorithmic Python json-solve-v1."""
def solve_regular_expression_matching(data):
    text, pattern = (data['text'], data['pattern'])
    dp = [[False] * (len(pattern) + 1) for _ in range(len(text) + 1)]
    dp[0][0] = True
    for j in range(2, len(pattern) + 1):
        if pattern[j - 1] == '*':
            dp[0][j] = dp[0][j - 2]
    for i in range(1, len(text) + 1):
        for j in range(1, len(pattern) + 1):
            if pattern[j - 1] == '*':
                dp[i][j] = dp[i][j - 2] or ((pattern[j - 2] == '.' or pattern[j - 2] == text[i - 1]) and dp[i - 1][j])
            else:
                dp[i][j] = (pattern[j - 1] == '.' or pattern[j - 1] == text[i - 1]) and dp[i - 1][j - 1]
    return dp[-1][-1]

def solve(data):
    return solve_regular_expression_matching(data)
