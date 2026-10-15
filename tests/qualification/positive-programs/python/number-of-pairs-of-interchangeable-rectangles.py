"""number-of-pairs-of-interchangeable-rectangles dsa-037-v1; algorithmic Python json-solve-v1."""
from collections import Counter
from math import gcd

def solve_number_of_pairs_of_interchangeable_rectangles(data):
    counts, pairs = (Counter(), 0)
    for width, height in data['rectangles']:
        divisor = gcd(width, height)
        ratio = (width // divisor, height // divisor)
        pairs += counts[ratio]
        counts[ratio] += 1
    return pairs

def solve(data):
    return solve_number_of_pairs_of_interchangeable_rectangles(data)
