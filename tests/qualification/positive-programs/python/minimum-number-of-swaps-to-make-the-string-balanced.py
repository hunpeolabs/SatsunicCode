"""minimum-number-of-swaps-to-make-the-string-balanced dsa-036-v1; algorithmic Python json-solve-v1."""
def solve_minimum_number_of_swaps_to_make_the_string_balanced(data):
    balance = minimum = 0
    for bracket in data['brackets']:
        balance += 1 if bracket == '[' else -1
        minimum = min(minimum, balance)
    return (-minimum + 1) // 2

def solve(data):
    return solve_minimum_number_of_swaps_to_make_the_string_balanced(data)
