"""set-matrix-zeroes dsa-397-v1; algorithmic Python json-solve-v1."""
def solve_set_matrix_zeroes(data):
    matrix = data['matrix']
    rows, columns = (set(), set())
    for r, row in enumerate(matrix):
        for c, value in enumerate(row):
            if value == 0:
                rows.add(r)
                columns.add(c)
    return [[0 if r in rows or c in columns else v for c, v in enumerate(row)] for r, row in enumerate(matrix)]

def solve(data):
    return solve_set_matrix_zeroes(data)
