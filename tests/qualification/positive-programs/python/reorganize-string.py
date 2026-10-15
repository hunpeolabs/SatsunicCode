"""reorganize-string dsa-227-v1; algorithmic Python json-solve-v1."""
from collections import Counter
import heapq

def solve_reorganize_string(data):
    heap = [(-count, c) for c, count in Counter(data['text']).items()]
    heapq.heapify(heap)
    previous, result = (None, [])
    while heap:
        count, char = heapq.heappop(heap)
        result.append(char)
        count += 1
        if previous and previous[0] < 0:
            heapq.heappush(heap, previous)
        previous = (count, char)
    return '' if previous and previous[0] < 0 else ''.join(result)

def solve(data):
    return solve_reorganize_string(data)
