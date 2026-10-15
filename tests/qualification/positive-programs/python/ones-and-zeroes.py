"""ones-and-zeroes dsa-347-v1; algorithmic Python json-solve-v1."""
def solve_ones_and_zeroes(data):
    zeros, ones = (data['zeros'], data['ones'])
    dp = [[0] * (ones + 1) for _ in range(zeros + 1)]
    for word in data['words']:
        z, o = (word.count('0'), word.count('1'))
        for i in range(zeros, z - 1, -1):
            for j in range(ones, o - 1, -1):
                dp[i][j] = max(dp[i][j], 1 + dp[i - z][j - o])
    return dp[zeros][ones]

def solve(data):
    return solve_ones_and_zeroes(data)
