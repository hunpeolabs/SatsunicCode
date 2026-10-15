"""hand-of-straights dsa-369-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_hand_of_straights(data):
    counts, size = (Counter(data['hand']), data['groupSize'])
    if len(data['hand']) % size:
        return False
    for value in sorted(counts):
        count = counts[value]
        if count:
            for following in range(value, value + size):
                if counts[following] < count:
                    return False
                counts[following] -= count
    return True

def solve(data):
    return solve_hand_of_straights(data)
