"""ugly-number dsa-401-v1; algorithmic Python json-solve-v1."""
def solve_ugly_number(data):
    value = data['number']
    if value <= 0:
        return False
    for divisor in (2, 3, 5):
        while value % divisor == 0:
            value //= divisor
    return value == 1

def solve(data):
    return solve_ugly_number(data)
