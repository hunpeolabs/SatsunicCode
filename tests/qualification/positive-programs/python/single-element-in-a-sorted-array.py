"""single-element-in-a-sorted-array dsa-120-v1; algorithmic Python json-solve-v1."""
def solve_single_element_in_a_sorted_array(data):
    a, low = (data['values'], 0)
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        mid -= mid % 2
        if a[mid] == a[mid + 1]:
            low = mid + 2
        else:
            high = mid
    return a[low]

def solve(data):
    return solve_single_element_in_a_sorted_array(data)
