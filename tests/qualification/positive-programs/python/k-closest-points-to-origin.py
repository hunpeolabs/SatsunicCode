"""k-closest-points-to-origin dsa-217-v1; algorithmic Python json-solve-v1."""
def solve_k_closest_points_to_origin(data):
    return sorted(range(len(data['points'])), key=lambda i: (sum((v * v for v in data['points'][i])), i))[:data['k']]

def solve(data):
    return solve_k_closest_points_to_origin(data)
