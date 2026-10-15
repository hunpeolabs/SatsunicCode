"""range-sum-query-2d-immutable dsa-049-v1; algorithmic Python json-solve-v1."""
def solve_range_sum_query_2d_immutable(data):
    matrix = data['matrix']
    rows, columns = (len(matrix), len(matrix[0]) if matrix else 0)
    prefix = [[0] * (columns + 1) for _ in range(rows + 1)]
    for row in range(rows):
        for column in range(columns):
            prefix[row + 1][column + 1] = matrix[row][column] + prefix[row][column + 1] + prefix[row + 1][column] - prefix[row][column]
    return [prefix[c + 1][d + 1] - prefix[a][d + 1] - prefix[c + 1][b] + prefix[a][b] for a, b, c, d in data['queries']]

def solve(data):
    return solve_range_sum_query_2d_immutable(data)
