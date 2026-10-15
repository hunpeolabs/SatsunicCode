"""find-k-closest-elements dsa-090-v1; algorithmic Python json-solve-v1."""
def solve_find_k_closest_elements(data):
    a, k, x = (data['values'], data['k'], data['x'])
    if not k:
        return []
    low, high = (0, len(a) - k)
    while low < high:
        mid = (low + high) // 2
        if x - a[mid] > a[mid + k] - x:
            low = mid + 1
        else:
            high = mid
    return a[low:low + k]

def solve(data):
    return solve_find_k_closest_elements(data)
