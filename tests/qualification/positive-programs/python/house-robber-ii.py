"""house-robber-ii dsa-303-v1; algorithmic Python json-solve-v1."""
def linear_rob(values):
    two = one = 0
    for value in values:
        two, one = (one, max(one, two + value))
    return one

def solve_house_robber_ii(data):
    a = data['values']
    return (a[0] if a else 0) if len(a) < 2 else max(linear_rob(a[:-1]), linear_rob(a[1:]))

def solve(data):
    return solve_house_robber_ii(data)
