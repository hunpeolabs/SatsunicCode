"""longest-increasing-path-in-a-matrix dsa-345-v1; algorithmic Python json-solve-v1."""
def solve_longest_increasing_path_in_a_matrix(data):
    matrix = data['matrix']
    rows, columns = (len(matrix), len(matrix[0]) if matrix else 0)
    dp = [[1] * columns for _ in matrix]
    best = 0
    for value, r, c in sorted(((matrix[r][c], r, c) for r in range(rows) for c in range(columns))):
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < columns and (matrix[nr][nc] < value):
                dp[r][c] = max(dp[r][c], dp[nr][nc] + 1)
        best = max(best, dp[r][c])
    return best

def solve(data):
    return solve_longest_increasing_path_in_a_matrix(data)
