"""permutations-ii dsa-239-v1; algorithmic Python json-solve-v1."""
from collections import Counter

def solve_permutations_ii(data):
    counts, path, result = (Counter(data['values']), [], [])

    def visit():
        if len(path) == len(data['values']):
            result.append(path[:])
            return
        for value in sorted(counts):
            if counts[value]:
                counts[value] -= 1
                path.append(value)
                visit()
                path.pop()
                counts[value] += 1
    visit()
    return result

def solve(data):
    return solve_permutations_ii(data)
