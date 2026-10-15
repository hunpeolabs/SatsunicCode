"""median-of-two-sorted-arrays dsa-136-v1; algorithmic Python json-solve-v1."""
def solve_median_of_two_sorted_arrays(data):
    x, y = (data['a'], data['b'])
    if len(x) > len(y):
        x, y = (y, x)
    left_count = (len(x) + len(y) + 1) // 2
    low, high = (0, len(x))
    while low <= high:
        i = (low + high) // 2
        j = left_count - i
        xl = x[i - 1] if i else float('-inf')
        xr = x[i] if i < len(x) else float('inf')
        yl = y[j - 1] if j else float('-inf')
        yr = y[j] if j < len(y) else float('inf')
        if xl <= yr and yl <= xr:
            return max(xl, yl) if (len(x) + len(y)) % 2 else (max(xl, yl) + min(xr, yr)) / 2
        if xl > yr:
            high = i - 1
        else:
            low = i + 1
    raise ValueError('invalid sorted input')

def solve(data):
    return solve_median_of_two_sorted_arrays(data)
