"""minimum-cost-for-tickets dsa-319-v1; algorithmic Python json-solve-v1."""
def solve_minimum_cost_for_tickets(data):
    days, costs = (data['days'], data['costs'])
    last = days[-1] if days else 0
    travel, dp = (set(days), [0] * (last + 1))
    for day in range(1, last + 1):
        dp[day] = min((dp[max(0, day - duration)] + cost for duration, cost in zip((1, 7, 30), costs))) if day in travel else dp[day - 1]
    return dp[last]

def solve(data):
    return solve_minimum_cost_for_tickets(data)
