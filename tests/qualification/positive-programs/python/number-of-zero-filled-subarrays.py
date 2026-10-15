"""number-of-zero-filled-subarrays dsa-055-v1; algorithmic Python json-solve-v1."""
def solve_number_of_zero_filled_subarrays(data):
    run = total = 0
    for value in data['values']:
        run = run + 1 if value == 0 else 0
        total += run
    return total

def solve(data):
    return solve_number_of_zero_filled_subarrays(data)
