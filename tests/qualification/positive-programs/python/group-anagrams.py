"""group-anagrams dsa-009-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_group_anagrams(data):
    groups = defaultdict(list)
    for word in data['words']:
        groups[tuple(sorted(word))].append(word)
    return sorted((sorted(group) for group in groups.values()))

def solve(data):
    return solve_group_anagrams(data)
