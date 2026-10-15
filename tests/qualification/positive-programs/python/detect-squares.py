"""detect-squares dsa-407-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_detect_squares(data):
    counts, result = (Counter(), [])
    for op in data['operations']:
        x, y = op['point']
        if op['op'] == 'add':
            counts[x, y] += 1
            result.append(None)
        else:
            total = 0
            for (px, py), count in counts.items():
                if px != x and abs(px - x) == abs(py - y):
                    total += count * counts[x, py] * counts[px, y]
            result.append(total)
    return result

def solve(data):
    return solve_detect_squares(data)
