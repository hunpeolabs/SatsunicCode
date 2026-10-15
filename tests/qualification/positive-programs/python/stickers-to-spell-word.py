"""stickers-to-spell-word dsa-322-v1; algorithmic Python json-solve-v1."""
from collections import Counter
from functools import lru_cache

def solve_stickers_to_spell_word(data):
    supplies = [Counter(sticker) for sticker in data['stickers']]

    @lru_cache(None)
    def needed(remaining):
        if not remaining:
            return 0
        counts, best = (Counter(remaining), float('inf'))
        for supply in supplies:
            if supply[remaining[0]]:
                next_counts = counts - supply
                following = ''.join((c * next_counts[c] for c in sorted(next_counts)))
                best = min(best, 1 + needed(following))
        return best
    result = needed(''.join(sorted(data['target'])))
    return -1 if result == float('inf') else result

def solve(data):
    return solve_stickers_to_spell_word(data)
