"""successful-pairs-of-spells-and-potions dsa-123-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_left

def solve_successful_pairs_of_spells_and_potions(data):
    potions = sorted(data['potions'])
    return [len(potions) - bisect_left(potions, (data['success'] + spell - 1) // spell) for spell in data['spells']]

def solve(data):
    return solve_successful_pairs_of_spells_and_potions(data)
