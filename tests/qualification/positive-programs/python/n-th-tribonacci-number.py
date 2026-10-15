"""n-th-tribonacci-number dsa-323-v1; algorithmic Python json-solve-v1."""
def solve_n_th_tribonacci_number(data):
    n = data['n']
    if n == 0:
        return '0'
    if n < 3:
        return '1'
    a, b, c = (0, 1, 1)
    for _ in range(3, n + 1):
        a, b, c = (b, c, a + b + c)
    return str(c)

def solve(data):
    return solve_n_th_tribonacci_number(data)
