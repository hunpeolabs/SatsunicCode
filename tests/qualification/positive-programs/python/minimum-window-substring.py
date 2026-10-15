"""minimum-window-substring dsa-092-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_minimum_window_substring(data):
    text, pattern = (data['text'], data['pattern'])
    if not pattern:
        return ''
    needed = Counter(pattern)
    left, missing, best_start, best_length = (0, len(pattern), 0, len(text) + 1)
    for right, char in enumerate(text):
        if needed[char] > 0:
            missing -= 1
        needed[char] -= 1
        while missing == 0:
            if right - left + 1 < best_length:
                best_start, best_length = (left, right - left + 1)
            departed = text[left]
            needed[departed] += 1
            left += 1
            if needed[departed] > 0:
                missing += 1
    return '' if best_length > len(text) else text[best_start:best_start + best_length]

def solve(data):
    return solve_minimum_window_substring(data)
