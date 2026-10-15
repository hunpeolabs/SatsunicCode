"""maximum-frequency-stack dsa-111-v1; algorithmic Python json-solve-v1."""
from collections import Counter, defaultdict

def solve_maximum_frequency_stack(data):
    counts, groups = (Counter(), defaultdict(list))
    maximum, result = (0, [])
    for op in data['operations']:
        if op['op'] == 'push':
            value = op['value']
            counts[value] += 1
            groups[counts[value]].append(value)
            maximum = max(maximum, counts[value])
            result.append(None)
        elif maximum:
            value = groups[maximum].pop()
            counts[value] -= 1
            result.append(value)
            if not groups[maximum]:
                maximum -= 1
        else:
            result.append(None)
    return result

def solve(data):
    return solve_maximum_frequency_stack(data)
