"""matrix-diagonal-sum dsa-392-v1; algorithmic Python json-solve-v1."""
def solve_matrix_diagonal_sum(data):
    matrix, total = (data['matrix'], 0)
    for r in range(len(matrix)):
        total += matrix[r][r]
        if r != len(matrix) - r - 1:
            total += matrix[r][len(matrix) - r - 1]
    return total

def solve(data):
    return solve_matrix_diagonal_sum(data)
