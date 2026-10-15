"""ipo dsa-232-v1; algorithmic Python json-solve-v1."""
import heapq

def solve_ipo(data):
    projects, index, heap, capital = (sorted(zip(data['requirements'], data['profits'])), 0, [], data['capital'])
    for _ in range(data['k']):
        while index < len(projects) and projects[index][0] <= capital:
            heapq.heappush(heap, -projects[index][1])
            index += 1
        if not heap:
            break
        capital -= heapq.heappop(heap)
    return capital

def solve(data):
    return solve_ipo(data)
