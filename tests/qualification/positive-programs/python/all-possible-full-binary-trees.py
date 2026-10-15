"""all-possible-full-binary-trees dsa-204-v1; algorithmic Python json-solve-v1."""
from functools import lru_cache

def solve_all_possible_full_binary_trees(data):

    @lru_cache(None)
    def all_trees(count):
        if count == 1:
            return ('0,#,#',)
        if count % 2 == 0:
            return ()
        return tuple(('0,' + left + ',' + right for size in range(1, count, 2) for left in all_trees(size) for right in all_trees(count - size - 1)))
    return sorted(all_trees(data['n']))

def solve(data):
    return solve_all_possible_full_binary_trees(data)
