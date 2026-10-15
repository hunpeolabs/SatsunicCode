"""burst-balloons dsa-352-v1; algorithmic Python json-solve-v1."""
def solve_burst_balloons(data):
    padded = [1] + data['values'] + [1]
    n = len(padded)
    dp = [[0] * n for _ in padded]
    for width in range(2, n):
        for left in range(n - width):
            right = left + width
            dp[left][right] = max((dp[left][last] + dp[last][right] + padded[left] * padded[last] * padded[right] for last in range(left + 1, right)))
    return dp[0][-1]

def solve(data):
    return solve_burst_balloons(data)
