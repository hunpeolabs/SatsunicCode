"""maximum-value-of-k-coins-from-piles dsa-357-v1; algorithmic Python json-solve-v1."""
def solve_maximum_value_of_k_coins_from_piles(data):
    k = data['k']
    dp = [0] + [float('-inf')] * k
    for pile in data['piles']:
        prefix = [0]
        for coin in pile:
            prefix.append(prefix[-1] + coin)
        following = [float('-inf')] * (k + 1)
        for used in range(k + 1):
            for take in range(min(len(pile), k - used) + 1):
                following[used + take] = max(following[used + take], dp[used] + prefix[take])
        dp = following
    return dp[k]

def solve(data):
    return solve_maximum_value_of_k_coins_from_piles(data)
