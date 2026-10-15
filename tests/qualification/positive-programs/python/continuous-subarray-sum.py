"""continuous-subarray-sum dsa-044-v1; algorithmic Python json-solve-v1."""
def solve_continuous_subarray_sum(data):
    first, total, divisor = ({0: -1}, 0, abs(data['k']))
    for index, value in enumerate(data['values']):
        total += value
        remainder = total % divisor if divisor else total
        if remainder in first:
            if index - first[remainder] >= 2:
                return True
        else:
            first[remainder] = index
    return False

def solve(data):
    return solve_continuous_subarray_sum(data)
