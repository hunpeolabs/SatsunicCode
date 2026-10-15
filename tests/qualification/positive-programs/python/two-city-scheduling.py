"""two-city-scheduling dsa-377-v1; algorithmic Python json-solve-v1."""
def solve_two_city_scheduling(data):
    costs = sorted(data['costs'], key=lambda p: p[0] - p[1])
    return sum((p[0] if i < len(costs) // 2 else p[1] for i, p in enumerate(costs)))

def solve(data):
    return solve_two_city_scheduling(data)
