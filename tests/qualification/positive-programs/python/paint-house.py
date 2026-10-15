"""paint-house dsa-314-v1; algorithmic Python json-solve-v1."""
def solve_paint_house(data):
    previous = [0, 0, 0]
    for row in data['costs']:
        previous = [cost + min(previous[(i + 1) % 3], previous[(i + 2) % 3]) for i, cost in enumerate(row)]
    return min(previous)

def solve(data):
    return solve_paint_house(data)
