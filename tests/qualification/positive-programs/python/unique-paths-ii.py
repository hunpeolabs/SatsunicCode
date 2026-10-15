"""unique-paths-ii dsa-335-v1; algorithmic Python json-solve-v1."""
def solve_unique_paths_ii(data):
    grid = data['obstacles']
    dp = [1] + [0] * (len(grid[0]) - 1)
    for row in grid:
        for c, blocked in enumerate(row):
            if blocked:
                dp[c] = 0
            elif c:
                dp[c] += dp[c - 1]
    return str(dp[-1])

def solve(data):
    return solve_unique_paths_ii(data)
