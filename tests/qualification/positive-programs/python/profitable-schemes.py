"""profitable-schemes dsa-360-v1; algorithmic Python json-solve-v1."""
MOD = 1000000007

def solve_profitable_schemes(data):
    workers, minimum = (data['workers'], data['minProfit'])
    dp = [[0] * (minimum + 1) for _ in range(workers + 1)]
    dp[0][0] = 1
    for group, profit in zip(data['groups'], data['profits']):
        following = [row[:] for row in dp]
        for used in range(workers - group + 1):
            for p in range(minimum + 1):
                capped = min(minimum, p + profit)
                following[used + group][capped] = (following[used + group][capped] + dp[used][p]) % MOD
        dp = following
    return sum((row[minimum] for row in dp)) % MOD

def solve(data):
    return solve_profitable_schemes(data)
