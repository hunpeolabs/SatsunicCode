"""swim-in-rising-water dsa-294-v2; algorithmic Python json-solve-v1."""
import heapq

def grid_neighbors(grid, r, c):
    return [(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= r + dr < len(grid) and 0 <= c + dc < len(grid[0])]

def minimax_grid(grid, rising):
    rows, columns = (len(grid), len(grid[0]))
    distance = [[float('inf')] * columns for _ in grid]
    distance[0][0] = grid[0][0] if rising else 0
    heap = [(distance[0][0], 0, 0)]
    while heap:
        cost, r, c = heapq.heappop(heap)
        if cost != distance[r][c]:
            continue
        if r == rows - 1 and c == columns - 1:
            return cost
        for nr, nc in grid_neighbors(grid, r, c):
            value = max(cost, grid[nr][nc] if rising else abs(grid[r][c] - grid[nr][nc]))
            if value < distance[nr][nc]:
                distance[nr][nc] = value
                heapq.heappush(heap, (value, nr, nc))
    raise ValueError('unreachable grid')

def solve_swim_in_rising_water(data):
    return minimax_grid(data['grid'], True)

def solve(data):
    return solve_swim_in_rising_water(data)
