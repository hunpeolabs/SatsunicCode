"""delete-and-earn dsa-313-v1; algorithmic Python json-solve-v1."""
def linear_rob(values):
    two = one = 0
    for value in values:
        two, one = (one, max(one, two + value))
    return one

def solve_delete_and_earn(data):
    earned = [0] * 10001
    for value in data['values']:
        earned[value] += value
    return linear_rob(earned)

def solve(data):
    return solve_delete_and_earn(data)
