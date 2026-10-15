"""perfect-squares dsa-316-v1; algorithmic Python json-solve-v1."""
def solve_perfect_squares(data):
    value = data['value']
    squares = [root * root for root in range(1, int(value ** 0.5) + 1)]
    dp = [0] + [value + 1] * value
    for total in range(1, value + 1):
        dp[total] = min((dp[total - square] + 1 for square in squares if square <= total))
    return dp[value]

def solve(data):
    return solve_perfect_squares(data)
