"""find-peak-element dsa-122-v1; algorithmic Python json-solve-v1."""
def solve_find_peak_element(data):
    a, low = (data['values'], 0)
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        if a[mid] < a[mid + 1]:
            low = mid + 1
        else:
            high = mid
    return low

def solve(data):
    return solve_find_peak_element(data)
