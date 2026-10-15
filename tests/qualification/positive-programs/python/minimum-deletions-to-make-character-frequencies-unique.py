"""minimum-deletions-to-make-character-frequencies-unique dsa-379-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_minimum_deletions_to_make_character_frequencies_unique(data):
    allowed, deletions = (float('inf'), 0)
    for count in sorted(Counter(data['s']).values(), reverse=True):
        kept = max(0, min(count, allowed))
        deletions += count - kept
        allowed = kept - 1
    return deletions

def solve(data):
    return solve_minimum_deletions_to_make_character_frequencies_unique(data)
