"""longest-happy-string dsa-228-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_longest_happy_string(data):
    heap = [(-data[c], c) for c in 'abc' if data[c]]
    heapq.heapify(heap)
    result = []
    while heap:
        count, char = heapq.heappop(heap)
        if len(result) >= 2 and result[-1] == result[-2] == char:
            if not heap:
                break
            other_count, other = heapq.heappop(heap)
            result.append(other)
            if other_count + 1 < 0:
                heapq.heappush(heap, (other_count + 1, other))
            heapq.heappush(heap, (count, char))
        else:
            result.append(char)
            if count + 1 < 0:
                heapq.heappush(heap, (count + 1, char))
    return ''.join(result)

def solve(data):
    return solve_longest_happy_string(data)
