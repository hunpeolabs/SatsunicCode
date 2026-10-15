"""maximize-score-after-n-operations dsa-331-v1; algorithmic Python json-solve-v1."""
from math import gcd

def solve_maximize_score_after_n_operations(data):
    numbers = data['numbers']
    n = len(numbers)
    gcds = [[gcd(a, b) for b in numbers] for a in numbers]
    dp = [-1] * (1 << n)
    dp[0] = 0
    for mask in range(len(dp)):
        if dp[mask] < 0:
            continue
        operation = mask.bit_count() // 2 + 1
        for i in range(n):
            if mask >> i & 1:
                continue
            for j in range(i + 1, n):
                if not mask >> j & 1:
                    following = mask | 1 << i | 1 << j
                    dp[following] = max(dp[following], dp[mask] + operation * gcds[i][j])
    return dp[-1]

def solve(data):
    return solve_maximize_score_after_n_operations(data)
