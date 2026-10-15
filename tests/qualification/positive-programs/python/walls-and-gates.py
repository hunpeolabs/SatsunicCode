"""walls-and-gates dsa-261-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def solve_walls_and_gates(data):
    grid = [row[:] for row in data['rooms']]
    rows, columns = (len(grid), len(grid[0]) if grid else 0)
    queue = [(r, c) for r in range(rows) for c in range(columns) if grid[r][c] == 0]
    for r, c in queue:
        for nr, nc in neighbors(r, c, rows, columns):
            if grid[nr][nc] == 2147483647:
                grid[nr][nc] = grid[r][c] + 1
                queue.append((nr, nc))
    return grid

def solve(data):
    return solve_walls_and_gates(data)
