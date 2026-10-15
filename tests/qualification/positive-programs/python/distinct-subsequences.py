"""distinct-subsequences dsa-349-v1; algorithmic Python json-solve-v1."""
def solve_distinct_subsequences(data):
    target = data['target']
    dp = [1] + [0] * len(target)
    for char in data['source']:
        for j in range(len(target), 0, -1):
            if char == target[j - 1]:
                dp[j] += dp[j - 1]
    return str(dp[-1])

def solve(data):
    return solve_distinct_subsequences(data)
