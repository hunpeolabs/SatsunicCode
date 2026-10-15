"""evaluate-division dsa-284-v2; algorithmic Python json-solve-v1."""
from collections import defaultdict
from math import gcd

def rational(n, d=1):
    divisor = gcd(n, d)
    return (n // divisor, d // divisor)

def multiply(a, b):
    return rational(a[0] * b[0], a[1] * b[1])

def rational_json(value):
    return {'numerator': str(value[0]), 'denominator': str(value[1])}

def solve_evaluate_division(data):
    graph, result = (defaultdict(list), [])
    for equation in data['equations']:
        a, b, ratio = (equation['a'], equation['b'], equation['ratio'])
        value = rational(ratio['numerator'], ratio['denominator'])
        graph[a].append((b, value))
        graph[b].append((a, (value[1], value[0])))
    for start, end in data['queries']:
        answer = None
        if start in graph and end in graph:
            seen, queue = ({start}, [(start, (1, 1))])
            for at, value in queue:
                if at == end:
                    answer = rational_json(value)
                    break
                for child, weight in graph[at]:
                    if child not in seen:
                        seen.add(child)
                        queue.append((child, multiply(value, weight)))
        result.append(answer)
    return result

def solve(data):
    return solve_evaluate_division(data)
