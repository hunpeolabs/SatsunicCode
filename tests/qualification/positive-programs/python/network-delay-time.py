"""network-delay-time dsa-292-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_network_delay_time(data):
    graph, distance = ([[] for _ in range(data['n'])], [float('inf')] * data['n'])
    for a, b, w in data['times']:
        graph[a - 1].append((b - 1, w))
    distance[data['start'] - 1] = 0
    heap = [(0, data['start'] - 1)]
    while heap:
        cost, at = heapq.heappop(heap)
        if cost != distance[at]:
            continue
        for child, weight in graph[at]:
            if cost + weight < distance[child]:
                distance[child] = cost + weight
                heapq.heappush(heap, (cost + weight, child))
    return -1 if max(distance) == float('inf') else max(distance)

def solve(data):
    return solve_network_delay_time(data)
