"""reconstruct-itinerary dsa-290-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_reconstruct_itinerary(data):
    graph = defaultdict(list)
    for a, b in data['tickets']:
        graph[a].append(b)
    for row in graph.values():
        row.sort(reverse=True)
    stack, result = (['JFK'], [])
    while stack:
        if graph[stack[-1]]:
            stack.append(graph[stack[-1]].pop())
        else:
            result.append(stack.pop())
    return result[::-1]

def solve(data):
    return solve_reconstruct_itinerary(data)
