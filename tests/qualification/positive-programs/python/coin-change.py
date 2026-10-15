"""coin-change dsa-307-v1; algorithmic Python json-solve-v1."""
def solve_coin_change(data):
    amount, coins = (data['amount'], data['coins'])
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                dp[total] = min(dp[total], dp[total - coin] + 1)
    return dp[amount] if dp[amount] <= amount else -1

def solve(data):
    return solve_coin_change(data)
