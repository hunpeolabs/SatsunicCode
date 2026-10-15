"""maximum-subsequence-score dsa-222-v1; algorithmic Python json-solve-v1."""
import heapq

def subsequence_score(first, second, k, at_most=False):
    heap, total, best = ([], 0, 0)
    for limit, value in sorted(zip(second, first), reverse=True):
        heapq.heappush(heap, value)
        total += value
        if len(heap) > k:
            total -= heapq.heappop(heap)
        if at_most or len(heap) == k:
            best = max(best, total * limit)
    return best

def solve_maximum_subsequence_score(data):
    return subsequence_score(data['first'], data['second'], data['k'])

def solve(data):
    return solve_maximum_subsequence_score(data)
