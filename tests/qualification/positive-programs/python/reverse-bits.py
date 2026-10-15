"""reverse-bits dsa-414-v1; algorithmic Python json-solve-v1."""
def solve_reverse_bits(data):
    value, result = (data['n'], 0)
    for _ in range(32):
        result = result << 1 | value & 1
        value >>= 1
    return result

def solve(data):
    return solve_reverse_bits(data)
