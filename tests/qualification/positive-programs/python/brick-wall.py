"""brick-wall dsa-032-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_brick_wall(data):
    counts, best = (Counter(), 0)
    for row in data['wall']:
        position = 0
        for width in row[:-1]:
            position += width
            counts[position] += 1
            best = max(best, counts[position])
    return len(data['wall']) - best

def solve(data):
    return solve_brick_wall(data)
