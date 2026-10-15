"""sum-of-two-integers dsa-418-v1; algorithmic Python json-solve-v1."""
def solve_sum_of_two_integers(data):
    mask = 4294967295
    a, b = (data['a'] & mask, data['b'] & mask)
    while b:
        a, b = ((a ^ b) & mask, (a & b) << 1 & mask)
    return a if a < 2147483648 else a - 4294967296

def solve(data):
    return solve_sum_of_two_integers(data)
