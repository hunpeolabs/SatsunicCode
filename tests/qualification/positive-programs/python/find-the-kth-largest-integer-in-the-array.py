"""find-the-kth-largest-integer-in-the-array dsa-226-v1; algorithmic Python json-solve-v1."""
def solve_find_the_kth_largest_integer_in_the_array(data):
    return sorted(data['numbers'], key=lambda s: (len(s), s), reverse=True)[data['k'] - 1]

def solve(data):
    return solve_find_the_kth_largest_integer_in_the_array(data)
