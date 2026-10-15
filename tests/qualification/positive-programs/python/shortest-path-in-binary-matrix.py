"""shortest-path-in-binary-matrix dsa-270-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def solve_shortest_path_in_binary_matrix(data):
    grid, n = (data['grid'], len(data['grid']))
    if grid[0][0] or grid[-1][-1]:
        return -1
    queue, seen = ([(0, 0, 1)], {(0, 0)})
    for r, c, distance in queue:
        if r == c == n - 1:
            return distance
        for nr, nc in neighbors(r, c, n, n, True):
            if (nr, nc) not in seen and grid[nr][nc] == 0:
                seen.add((nr, nc))
                queue.append((nr, nc, distance + 1))
    return -1

def solve(data):
    return solve_shortest_path_in_binary_matrix(data)
