"""alien-dictionary dsa-295-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_alien_dictionary(data):
    words = data['words']
    graph = {c: set() for word in words for c in word}
    for i in range(1, len(words)):
        a, b = (words[i - 1], words[i])
        j = 0
        while j < min(len(a), len(b)) and a[j] == b[j]:
            j += 1
        if j == len(b) and len(a) > len(b):
            return ''
        if j < min(len(a), len(b)):
            graph[a[j]].add(b[j])
    degree = {c: 0 for c in graph}
    for row in graph.values():
        for c in row:
            degree[c] += 1
    heap = [c for c in graph if degree[c] == 0]
    heapq.heapify(heap)
    result = []
    while heap:
        c = heapq.heappop(heap)
        result.append(c)
        for child in graph[c]:
            degree[child] -= 1
            if degree[child] == 0:
                heapq.heappush(heap, child)
    return ''.join(result) if len(result) == len(graph) else ''

def solve(data):
    return solve_alien_dictionary(data)
