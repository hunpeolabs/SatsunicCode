"""combination-sum-iv dsa-315-v1; algorithmic Python json-solve-v1."""
def solve_combination_sum_iv(data):
    dp = [0] * (data['target'] + 1)
    dp[0] = 1
    for total in range(1, len(dp)):
        dp[total] = sum((dp[total - value] for value in data['numbers'] if value <= total))
    return str(dp[-1])

def solve(data):
    return solve_combination_sum_iv(data)
