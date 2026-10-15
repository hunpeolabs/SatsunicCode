"""product-of-array-except-self dsa-026-v1; algorithmic Python json-solve-v1."""
def solve_product_of_array_except_self(data):
    values = data['values']
    result = [1] * len(values)
    product = 1
    for index, value in enumerate(values):
        result[index] = product
        product *= value
    product = 1
    for index in range(len(values) - 1, -1, -1):
        result[index] *= product
        product *= values[index]
    return result

def solve(data):
    return solve_product_of_array_except_self(data)
