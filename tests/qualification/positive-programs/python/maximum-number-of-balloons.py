"""maximum-number-of-balloons dsa-020-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_maximum_number_of_balloons(data):
    counts = Counter(data['text'])
    return min(counts['b'], counts['a'], counts['n'], counts['l'] // 2, counts['o'] // 2)

def solve(data):
    return solve_maximum_number_of_balloons(data)
