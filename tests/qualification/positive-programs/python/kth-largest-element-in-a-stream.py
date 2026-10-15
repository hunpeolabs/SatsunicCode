"""kth-largest-element-in-a-stream dsa-215-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_kth_largest_element_in_a_stream(data):
    heap, k, result = ([], data['k'], [])
    for value in data['initial']:
        heapq.heappush(heap, value)
        if len(heap) > k:
            heapq.heappop(heap)
    for value in data['additions']:
        heapq.heappush(heap, value)
        if len(heap) > k:
            heapq.heappop(heap)
        result.append(heap[0] if len(heap) == k else None)
    return result

def solve(data):
    return solve_kth_largest_element_in_a_stream(data)
