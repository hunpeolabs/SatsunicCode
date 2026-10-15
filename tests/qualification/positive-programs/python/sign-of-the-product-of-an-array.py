"""sign-of-the-product-of-an-array dsa-052-v1; algorithmic Python json-solve-v1."""
def solve_sign_of_the_product_of_an_array(data):
    result = 1
    for value in data['values']:
        if value == 0:
            return 0
        if value < 0:
            result = -result
    return result

def solve(data):
    return solve_sign_of_the_product_of_an_array(data)
