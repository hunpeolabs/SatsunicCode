"""minimum-number-of-flips-to-make-the-binary-string-alternating dsa-088-v1; algorithmic Python json-solve-v1."""
def solve_minimum_number_of_flips_to_make_the_binary_string_alternating(data):
    bits = data['bits']
    n = len(bits)
    if not n:
        return 0
    mismatches = 0
    best = n
    for i in range(2 * n):
        mismatches += int(bits[i % n]) != i % 2
        if i >= n:
            mismatches -= int(bits[(i - n) % n]) != (i - n) % 2
        if i >= n - 1:
            best = min(best, mismatches, n - mismatches)
    return best

def solve(data):
    return solve_minimum_number_of_flips_to_make_the_binary_string_alternating(data)
