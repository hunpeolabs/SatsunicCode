"""count-all-valid-pickup-and-delivery-options dsa-333-v1; algorithmic Python json-solve-v1."""
def solve_count_all_valid_pickup_and_delivery_options(data):
    count = 1
    for i in range(1, data['n'] + 1):
        count = count * i * (2 * i - 1) % 1000000007
    return count

def solve(data):
    return solve_count_all_valid_pickup_and_delivery_options(data)
