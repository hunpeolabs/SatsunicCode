"""maximal-square dsa-346-v1; algorithmic Python json-solve-v1."""
def solve_maximal_square(data):
    columns = len(data['matrix'][0]) if data['matrix'] else 0
    dp, best = ([0] * (columns + 1), 0)
    for row in data['matrix']:
        diagonal = 0
        for c in range(1, columns + 1):
            above = dp[c]
            dp[c] = 1 + min(above, dp[c - 1], diagonal) if row[c - 1] else 0
            best = max(best, dp[c])
            diagonal = above
    return best * best

def solve(data):
    return solve_maximal_square(data)
