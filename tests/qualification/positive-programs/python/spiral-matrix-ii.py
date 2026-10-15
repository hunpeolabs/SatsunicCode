"""spiral-matrix-ii dsa-396-v1; algorithmic Python json-solve-v1."""
def spiral_positions(rows, columns):
    result = []
    top, bottom, left, right = (0, rows - 1, 0, columns - 1)
    while top <= bottom and left <= right:
        result.extend(((top, c) for c in range(left, right + 1)))
        top += 1
        result.extend(((r, right) for r in range(top, bottom + 1)))
        right -= 1
        if top <= bottom:
            result.extend(((bottom, c) for c in range(right, left - 1, -1)))
            bottom -= 1
        if left <= right:
            result.extend(((r, left) for r in range(bottom, top - 1, -1)))
            left += 1
    return result

def solve_spiral_matrix_ii(data):
    n = data['size']
    result = [[0] * n for _ in range(n)]
    for value, (r, c) in enumerate(spiral_positions(n, n), 1):
        result[r][c] = value
    return result

def solve(data):
    return solve_spiral_matrix_ii(data)
