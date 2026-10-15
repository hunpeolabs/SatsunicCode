"""minimize-deviation-in-array dsa-221-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_minimize_deviation_in_array(data):
    a = [v * 2 if v % 2 else v for v in data['values']]
    low, best, heap = (min(a), float('inf'), [-v for v in a])
    heapq.heapify(heap)
    while heap:
        value = -heapq.heappop(heap)
        best = min(best, value - low)
        if value % 2:
            break
        value //= 2
        low = min(low, value)
        heapq.heappush(heap, -value)
    return best

def solve(data):
    return solve_minimize_deviation_in_array(data)
