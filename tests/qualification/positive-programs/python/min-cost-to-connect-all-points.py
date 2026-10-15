"""min-cost-to-connect-all-points dsa-291-v2; algorithmic Python json-solve-v1."""
def solve_min_cost_to_connect_all_points(data):
    points = data['points']
    if not points:
        return 0
    used, distance, total = (set(), [float('inf')] * len(points), 0)
    distance[0] = 0
    for _ in points:
        at = min((i for i in range(len(points)) if i not in used), key=lambda i: distance[i])
        used.add(at)
        total += distance[at]
        for i in range(len(points)):
            if i not in used:
                distance[i] = min(distance[i], abs(points[at][0] - points[i][0]) + abs(points[at][1] - points[i][1]))
    return total

def solve(data):
    return solve_min_cost_to_connect_all_points(data)
