"""house-robber dsa-302-v1; algorithmic Python json-solve-v1."""
def linear_rob(values):
    two = one = 0
    for value in values:
        two, one = (one, max(one, two + value))
    return one

def solve_house_robber(data):
    return linear_rob(data['values'])

def solve(data):
    return solve_house_robber(data)
