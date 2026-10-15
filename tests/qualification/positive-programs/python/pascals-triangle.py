"""pascals-triangle dsa-010-v1; algorithmic Python json-solve-v1."""
def solve_pascals_triangle(data):
    result = []
    for index in range(data['rows']):
        row = [1] * (index + 1)
        for column in range(1, index):
            row[column] = result[-1][column - 1] + result[-1][column]
        result.append(row)
    return result

def solve(data):
    return solve_pascals_triangle(data)
