"""top-k-frequent-elements dsa-025-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_top_k_frequent_elements(data):
    counts = Counter(data['values'])
    return sorted(counts, key=lambda value: (-counts[value], value))[:data['k']]

def solve(data):
    return solve_top_k_frequent_elements(data)
