"""min-cost-climbing-stairs dsa-301-v1; algorithmic Python json-solve-v1."""
def solve_min_cost_climbing_stairs(data):
    a = b = 0
    for i in range(2, len(data['cost']) + 1):
        a, b = (b, min(b + data['cost'][i - 1], a + data['cost'][i - 2]))
    return b

def solve(data):
    return solve_min_cost_climbing_stairs(data)
