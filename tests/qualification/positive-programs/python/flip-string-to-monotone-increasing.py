"""flip-string-to-monotone-increasing dsa-356-v1; algorithmic Python json-solve-v1."""
def solve_flip_string_to_monotone_increasing(data):
    ones = flips = 0
    for bit in data['bits']:
        if bit == '1':
            ones += 1
        else:
            flips = min(flips + 1, ones)
    return flips

def solve(data):
    return solve_flip_string_to_monotone_increasing(data)
