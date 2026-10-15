"""shift-2d-grid dsa-402-v1; algorithmic Python json-solve-v1."""
def solve_shift_2d_grid(data):
    grid = data['grid']
    rows, columns = (len(grid), len(grid[0]) if grid else 0)
    if not rows or not columns:
        return [row[:] for row in grid]
    result = [[0] * columns for _ in grid]
    for r, row in enumerate(grid):
        for c, value in enumerate(row):
            destination = (r * columns + c + data['shift']) % (rows * columns)
            result[destination // columns][destination % columns] = value
    return result

def solve(data):
    return solve_shift_2d_grid(data)
