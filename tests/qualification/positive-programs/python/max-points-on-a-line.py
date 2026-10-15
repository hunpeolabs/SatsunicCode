"""max-points-on-a-line dsa-393-v1; algorithmic Python json-solve-v1."""
from collections import Counter
from math import gcd

def solve_max_points_on_a_line(data):
    points, best = (data['points'], 0)
    for i, (x, y) in enumerate(points):
        slopes, same = (Counter(), 1)
        for j, (a, b) in enumerate(points):
            if i == j:
                continue
            dx, dy = (a - x, b - y)
            if dx == dy == 0:
                same += 1
                continue
            divisor = gcd(dx, dy)
            dx, dy = (dx // divisor, dy // divisor)
            if dx < 0 or (dx == 0 and dy < 0):
                dx, dy = (-dx, -dy)
            slopes[dx, dy] += 1
        best = max(best, same + max(slopes.values(), default=0))
    return best

def solve(data):
    return solve_max_points_on_a_line(data)
