"""number-of-1-bits dsa-412-v1; algorithmic Python json-solve-v1."""
def solve_number_of_1_bits(data):
    return data['n'].bit_count()

def solve(data):
    return solve_number_of_1_bits(data)
