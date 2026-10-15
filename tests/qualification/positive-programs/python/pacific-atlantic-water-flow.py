"""pacific-atlantic-water-flow dsa-257-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def solve_pacific_atlantic_water_flow(data):
    grid = data['heights']
    if not grid:
        return []
    rows, columns = (len(grid), len(grid[0]))

    def reach(pacific):
        seen = {(r, c) for r in range(rows) for c in range(columns) if r == 0 or c == 0 if pacific}
        if not pacific:
            seen = {(r, c) for r in range(rows) for c in range(columns) if r == rows - 1 or c == columns - 1}
        queue = list(seen)
        for r, c in queue:
            for nr, nc in neighbors(r, c, rows, columns):
                if (nr, nc) not in seen and grid[nr][nc] >= grid[r][c]:
                    seen.add((nr, nc))
                    queue.append((nr, nc))
        return seen
    return [list(cell) for cell in sorted(reach(True) & reach(False))]

def solve(data):
    return solve_pacific_atlantic_water_flow(data)
