"""number-of-enclaves dsa-281-v2; algorithmic Python json-solve-v1."""
def grid_neighbors(grid, r, c):
    return [(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= r + dr < len(grid) and 0 <= c + dc < len(grid[0])]

def interior_groups(grid, land):
    seen, groups = (set(), [])
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            if value != land or (r, c) in seen:
                continue
            queue, boundary = ([(r, c)], False)
            seen.add((r, c))
            for nr, nc in queue:
                boundary |= nr in (0, len(grid) - 1) or nc in (0, len(row) - 1)
                for child in grid_neighbors(grid, nr, nc):
                    x, y = child
                    if grid[x][y] == land and child not in seen:
                        seen.add(child)
                        queue.append(child)
            if not boundary:
                groups.append(queue)
    return groups

def solve_number_of_enclaves(data):
    return sum((len(group) for group in interior_groups(data['grid'], 1)))

def solve(data):
    return solve_number_of_enclaves(data)
