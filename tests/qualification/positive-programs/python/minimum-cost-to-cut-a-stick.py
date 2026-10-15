"""minimum-cost-to-cut-a-stick dsa-361-v1; algorithmic Python json-solve-v1."""
def solve_minimum_cost_to_cut_a_stick(data):
    points = [0] + sorted(data['cuts']) + [data['length']]
    n = len(points)
    dp = [[0] * n for _ in points]
    for width in range(2, n):
        for left in range(n - width):
            right = left + width
            dp[left][right] = points[right] - points[left] + min((dp[left][first] + dp[first][right] for first in range(left + 1, right)))
    return dp[0][-1]

def solve(data):
    return solve_minimum_cost_to_cut_a_stick(data)
