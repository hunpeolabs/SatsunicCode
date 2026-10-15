"""island-perimeter dsa-251-v1; algorithmic Python json-solve-v1."""
def solve_island_perimeter(data):
    grid, total = (data['grid'], 0)
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            if value:
                total += 4
                if r and grid[r - 1][c]:
                    total -= 2
                if c and grid[r][c - 1]:
                    total -= 2
    return total

def solve(data):
    return solve_island_perimeter(data)
