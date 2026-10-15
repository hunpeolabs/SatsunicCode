"""count-sub-islands dsa-256-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def land_groups(grid):
    rows, columns = (len(grid), len(grid[0]) if grid else 0)
    seen, groups = (set(), [])
    for r in range(rows):
        for c in range(columns):
            if grid[r][c] != 1 or (r, c) in seen:
                continue
            group = [(r, c)]
            seen.add((r, c))
            for nr, nc in group:
                for child in neighbors(nr, nc, rows, columns):
                    x, y = child
                    if grid[x][y] == 1 and child not in seen:
                        seen.add(child)
                        group.append(child)
            groups.append(group)
    return groups

def solve_count_sub_islands(data):
    return sum((all((data['grid1'][r][c] == 1 for r, c in group)) for group in land_groups(data['grid2'])))

def solve(data):
    return solve_count_sub_islands(data)
