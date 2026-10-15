"""permutation-in-string dsa-084-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_permutation_in_string(data):
    text, pattern = (data['text'], data['pattern'])
    if not pattern:
        return True
    needed, window = (Counter(pattern), Counter())
    for i, char in enumerate(text):
        window[char] += 1
        if i >= len(pattern):
            old = text[i - len(pattern)]
            window[old] -= 1
            if window[old] == 0:
                del window[old]
        if window == needed:
            return True
    return False

def solve(data):
    return solve_permutation_in_string(data)
