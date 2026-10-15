"""triangle dsa-312-v1; algorithmic Python json-solve-v1."""
def solve_triangle(data):
    triangle = data['triangle']
    if not triangle:
        return 0
    work = triangle[-1][:]
    for row in reversed(triangle[:-1]):
        for c, value in enumerate(row):
            work[c] = value + min(work[c], work[c + 1])
    return work[0]

def solve(data):
    return solve_triangle(data)
