"""find-minimum-in-rotated-sorted-array dsa-127-v1; algorithmic Python json-solve-v1."""
def solve_find_minimum_in_rotated_sorted_array(data):
    a, low = (data['values'], 0)
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        if a[mid] > a[high]:
            low = mid + 1
        else:
            high = mid
    return a[low]

def solve(data):
    return solve_find_minimum_in_rotated_sorted_array(data)
