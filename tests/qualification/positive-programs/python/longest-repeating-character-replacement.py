"""longest-repeating-character-replacement dsa-083-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_longest_repeating_character_replacement(data):
    counts = Counter()
    text, k = (data['text'], data['k'])
    left = most = best = 0
    for right, char in enumerate(text):
        counts[char] += 1
        most = max(most, counts[char])
        while right - left + 1 - most > k:
            counts[text[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best

def solve(data):
    return solve_longest_repeating_character_replacement(data)
