"""find-the-difference-of-two-arrays dsa-053-v1; algorithmic Python json-solve-v1."""
def solve_find_the_difference_of_two_arrays(data):
    left, right = (set(data['a']), set(data['b']))
    return [sorted(left - right), sorted(right - left)]

def solve(data):
    return solve_find_the_difference_of_two_arrays(data)
