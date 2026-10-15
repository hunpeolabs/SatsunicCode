"""coin-change-ii dsa-340-v1; algorithmic Python json-solve-v1."""
def solve_coin_change_ii(data):
    dp = [1] + [0] * data['amount']
    for coin in data['coins']:
        for total in range(coin, len(dp)):
            dp[total] += dp[total - coin]
    return str(dp[-1])

def solve(data):
    return solve_coin_change_ii(data)
