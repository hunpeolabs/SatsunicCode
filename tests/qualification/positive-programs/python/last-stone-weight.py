"""last-stone-weight dsa-216-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_last_stone_weight(data):
    heap = [-v for v in data['stones']]
    heapq.heapify(heap)
    while len(heap) > 1:
        a, b = (-heapq.heappop(heap), -heapq.heappop(heap))
        if a != b:
            heapq.heappush(heap, b - a)
    return -heap[0] if heap else 0

def solve(data):
    return solve_last_stone_weight(data)
