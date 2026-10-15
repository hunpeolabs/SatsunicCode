"""sort-colors dsa-030-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_sort_colors(data):
    counts = Counter(data['colors'])
    return [color for color in range(3) for _ in range(counts[color])]

def solve(data):
    return solve_sort_colors(data)
