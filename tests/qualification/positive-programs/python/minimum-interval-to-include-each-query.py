"""minimum-interval-to-include-each-query dsa-387-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_minimum_interval_to_include_each_query(data):
    intervals, points = (sorted(data['intervals']), sorted(((v, i) for i, v in enumerate(data['queries']))))
    result, heap, index = ([-1] * len(points), [], 0)
    for value, i in points:
        while index < len(intervals) and intervals[index][0] <= value:
            start, end = intervals[index]
            heapq.heappush(heap, (end - start + 1, end))
            index += 1
        while heap and heap[0][1] < value:
            heapq.heappop(heap)
        if heap:
            result[i] = heap[0][0]
    return result

def solve(data):
    return solve_minimum_interval_to_include_each_query(data)
