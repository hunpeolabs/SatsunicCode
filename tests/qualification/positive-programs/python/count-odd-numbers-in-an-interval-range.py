"""count-odd-numbers-in-an-interval-range dsa-391-v1; algorithmic Python json-solve-v1."""
def solve_count_odd_numbers_in_an_interval_range(data):
    return (data['high'] + 1) // 2 - data['low'] // 2

def solve(data):
    return solve_count_odd_numbers_in_an_interval_range(data)
