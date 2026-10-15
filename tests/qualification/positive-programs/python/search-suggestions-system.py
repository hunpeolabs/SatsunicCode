"""search-suggestions-system dsa-134-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left

def solve_search_suggestions_system(data):
    products, word = (sorted(data['products']), data['searchWord'])
    result = []
    for size in range(1, len(word) + 1):
        prefix = word[:size]
        i = bisect_left(products, prefix)
        result.append([p for p in products[i:i + 3] if p.startswith(prefix)])
    return result

def solve(data):
    return solve_search_suggestions_system(data)
