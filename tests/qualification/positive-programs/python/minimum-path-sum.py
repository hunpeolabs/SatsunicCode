"""minimum-path-sum dsa-344-v1; algorithmic Python json-solve-v1."""
def solve_minimum_path_sum(data):
    grid = data['grid']
    dp = [0] + [float('inf')] * (len(grid[0]) - 1)
    for row in grid:
        for c, value in enumerate(row):
            dp[c] = value + min(dp[c], dp[c - 1] if c else float('inf'))
    return dp[-1]

def solve(data):
    return solve_minimum_path_sum(data)
