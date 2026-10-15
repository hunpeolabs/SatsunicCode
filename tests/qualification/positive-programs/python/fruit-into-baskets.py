"""fruit-into-baskets dsa-086-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_fruit_into_baskets(data):
    a, counts = (data['fruits'], Counter())
    left = best = 0
    for right, value in enumerate(a):
        counts[value] += 1
        while len(counts) > 2:
            counts[a[left]] -= 1
            if counts[a[left]] == 0:
                del counts[a[left]]
            left += 1
        best = max(best, right - left + 1)
    return best

def solve(data):
    return solve_fruit_into_baskets(data)
