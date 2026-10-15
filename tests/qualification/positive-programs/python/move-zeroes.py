"""move-zeroes dsa-067-v1; algorithmic Python json-solve-v1."""
def solve_move_zeroes(data):
    nonzero = [v for v in data['values'] if v != 0]
    return nonzero + [0] * (len(data['values']) - len(nonzero))

def solve(data):
    return solve_move_zeroes(data)
