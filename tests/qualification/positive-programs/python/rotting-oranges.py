"""rotting-oranges dsa-260-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def solve_rotting_oranges(data):
    grid = [row[:] for row in data['grid']]
    rows, columns = (len(grid), len(grid[0]) if grid else 0)
    queue = [(r, c, 0) for r in range(rows) for c in range(columns) if grid[r][c] == 2]
    fresh = sum((v == 1 for row in grid for v in row))
    minute = 0
    for r, c, time in queue:
        for nr, nc in neighbors(r, c, rows, columns):
            if grid[nr][nc] == 1:
                grid[nr][nc] = 2
                fresh -= 1
                minute = time + 1
                queue.append((nr, nc, minute))
    return -1 if fresh else minute

def solve(data):
    return solve_rotting_oranges(data)
