"""eliminate-maximum-number-of-monsters dsa-376-v1; algorithmic Python json-solve-v1."""
def solve_eliminate_maximum_number_of_monsters(data):
    deadlines = sorted(((distance - 1) // speed for distance, speed in zip(data['dist'], data['speed'])))
    for i, deadline in enumerate(deadlines):
        if deadline < i:
            return i
    return len(deadlines)

def solve(data):
    return solve_eliminate_maximum_number_of_monsters(data)
