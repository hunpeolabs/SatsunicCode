"""rotate-image dsa-394-v1; algorithmic Python json-solve-v1."""
def solve_rotate_image(data):
    matrix = data['matrix']
    return [[matrix[len(matrix) - 1 - c][r] for c in range(len(matrix))] for r in range(len(matrix))]

def solve(data):
    return solve_rotate_image(data)
