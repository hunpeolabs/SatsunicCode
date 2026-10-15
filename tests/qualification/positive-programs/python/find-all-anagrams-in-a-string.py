"""find-all-anagrams-in-a-string dsa-040-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_find_all_anagrams_in_a_string(data):
    text, pattern = (data['text'], data['pattern'])
    need, missing, result = (Counter(pattern), len(pattern), [])
    for right, letter in enumerate(text):
        if need[letter] > 0:
            missing -= 1
        need[letter] -= 1
        if right >= len(pattern):
            previous = text[right - len(pattern)]
            need[previous] += 1
            if need[previous] > 0:
                missing += 1
        if right >= len(pattern) - 1 and missing == 0:
            result.append(right - len(pattern) + 1)
    return result

def solve(data):
    return solve_find_all_anagrams_in_a_string(data)
