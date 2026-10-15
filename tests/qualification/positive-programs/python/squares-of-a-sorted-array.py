"""squares-of-a-sorted-array dsa-117-v1; algorithmic Python json-solve-v1."""
def solve_squares_of_a_sorted_array(data):
    a = data['values']
    result = [0] * len(a)
    low, high = (0, len(a) - 1)
    for i in range(len(a) - 1, -1, -1):
        if abs(a[low]) > abs(a[high]):
            result[i] = a[low] ** 2
            low += 1
        else:
            result[i] = a[high] ** 2
            high -= 1
    return result

def solve(data):
    return solve_squares_of_a_sorted_array(data)
