"""as-far-from-land-as-possible dsa-276-v2; algorithmic Python json-solve-v1."""
def grid_neighbors(grid, r, c):
    return [(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= r + dr < len(grid) and 0 <= c + dc < len(grid[0])]

def solve_as_far_from_land_as_possible(data):
    grid = data['grid']
    distance = [[-1] * len(grid[0]) for _ in grid]
    queue = [(r, c) for r, row in enumerate(grid) for c, value in enumerate(row) if value]
    if not queue or len(queue) == len(grid) * len(grid[0]):
        return -1
    for r, c in queue:
        distance[r][c] = 0
    best = 0
    for r, c in queue:
        for nr, nc in grid_neighbors(grid, r, c):
            if distance[nr][nc] == -1:
                distance[nr][nc] = distance[r][c] + 1
                best = max(best, distance[nr][nc])
                queue.append((nr, nc))
    return best

def solve(data):
    return solve_as_far_from_land_as_possible(data)
