"""integer-break dsa-320-v1; algorithmic Python json-solve-v1."""
def solve_integer_break(data):
    n = data['value']
    dp = [0] * (n + 1)
    for total in range(2, n + 1):
        dp[total] = max((max(left, dp[left]) * max(total - left, dp[total - left]) for left in range(1, total)))
    return str(dp[n])

def solve(data):
    return solve_integer_break(data)
