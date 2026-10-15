"""path-with-maximum-probability dsa-293-v1; algorithmic Python json-solve-v1."""
from math import gcd

def rational(n, d=1):
    divisor = gcd(n, d)
    return (n // divisor, d // divisor)

def multiply(a, b):
    return rational(a[0] * b[0], a[1] * b[1])

def rational_json(value):
    return {'numerator': str(value[0]), 'denominator': str(value[1])}

def solve_path_with_maximum_probability(data):
    graph, best, used = ([[] for _ in range(data['n'])], [(0, 1)] * data['n'], set())
    for a, b, n, d in data['edges']:
        weight = rational(n, d)
        graph[a].append((b, weight))
        graph[b].append((a, weight))
    best[data['start']] = (1, 1)
    for _ in range(data['n']):
        at = None
        for i in range(data['n']):
            if i not in used and (at is None or best[i][0] * best[at][1] > best[at][0] * best[i][1]):
                at = i
        used.add(at)
        for child, weight in graph[at]:
            if child in used:
                continue
            candidate = multiply(best[at], weight)
            if candidate[0] * best[child][1] > best[child][0] * candidate[1]:
                best[child] = candidate
    return rational_json(best[data['end']])

def solve(data):
    return solve_path_with_maximum_probability(data)
