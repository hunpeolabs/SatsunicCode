"""maximum-product-subarray dsa-308-v1; algorithmic Python json-solve-v1."""
def solve_maximum_product_subarray(data):
    a = data['values']
    high = low = best = a[0]
    for value in a[1:]:
        high, low = (max(value, high * value, low * value), min(value, high * value, low * value))
        best = max(best, high)
    return str(best)

def solve(data):
    return solve_maximum_product_subarray(data)
