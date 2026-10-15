"""naming-a-company dsa-060-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_naming_a_company(data):
    groups = defaultdict(set)
    for idea in data['ideas']:
        groups[idea[0]].add(idea[1:])
    prefixes, count = (list(groups), 0)
    for index, left in enumerate(prefixes):
        for right in prefixes[index + 1:]:
            common = len(groups[left] & groups[right])
            count += 2 * (len(groups[left]) - common) * (len(groups[right]) - common)
    return count

def solve(data):
    return solve_naming_a_company(data)
