"""maximum-performance-of-a-team dsa-231-v1; algorithmic Python json-solve-v1."""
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

def solve_maximum_performance_of_a_team(data):
    return subsequence_score(data['speeds'], data['efficiencies'], data['k'], True) % 1000000007

def solve(data):
    return solve_maximum_performance_of_a_team(data)
