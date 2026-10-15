"""unique-binary-search-trees-ii dsa-199-v1; algorithmic Python json-solve-v1."""
from functools import lru_cache

def solve_unique_binary_search_trees_ii(data):

    @lru_cache(None)
    def all_trees(low, high):
        if low > high:
            return ('#',)
        return tuple((str(root) + ',' + left + ',' + right for root in range(low, high + 1) for left in all_trees(low, root - 1) for right in all_trees(root + 1, high)))
    return sorted(all_trees(1, data['n']))

def solve(data):
    return solve_unique_binary_search_trees_ii(data)
