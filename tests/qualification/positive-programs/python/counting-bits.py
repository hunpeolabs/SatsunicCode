"""counting-bits dsa-413-v1; algorithmic Python json-solve-v1."""
def solve_counting_bits(data):
    dp = [0] * (data['n'] + 1)
    for i in range(1, len(dp)):
        dp[i] = dp[i >> 1] + (i & 1)
    return dp

def solve(data):
    return solve_counting_bits(data)
