"""stone-game-ii dsa-355-v1; algorithmic Python json-solve-v1."""
from functools import lru_cache

def solve_stone_game_ii(data):
    piles = data['piles']
    suffix = [0] * (len(piles) + 1)
    for i in range(len(piles) - 1, -1, -1):
        suffix[i] = suffix[i + 1] + piles[i]

    @lru_cache(None)
    def gain(index, m):
        if index >= len(piles):
            return 0
        if len(piles) - index <= 2 * m:
            return suffix[index]
        return max((suffix[index] - gain(index + take, max(m, take)) for take in range(1, 2 * m + 1)))
    return gain(0, 1)

def solve(data):
    return solve_stone_game_ii(data)
