"""climbing-stairs dsa-300-v1; algorithmic Python json-solve-v1."""
def solve_climbing_stairs(data):
    a = b = 1
    for _ in range(data['steps']):
        a, b = (b, a + b)
    return str(a)

def solve(data):
    return solve_climbing_stairs(data)
