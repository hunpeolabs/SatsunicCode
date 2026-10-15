"""array-with-elements-not-equal-to-average-of-neighbors dsa-076-v1; algorithmic Python json-solve-v1."""
def solve_array_with_elements_not_equal_to_average_of_neighbors(data):
    a = sorted(data['values'])
    for i in range(1, len(a) - 1, 2):
        a[i], a[i + 1] = (a[i + 1], a[i])
    return a

def solve(data):
    return solve_array_with_elements_not_equal_to_average_of_neighbors(data)
