"""non-decreasing-array dsa-050-v1; algorithmic Python json-solve-v1."""
def solve_non_decreasing_array(data):
    values, repairs = (data['values'][:], 0)
    for index in range(1, len(values)):
        if values[index - 1] <= values[index]:
            continue
        repairs += 1
        if repairs > 1:
            return False
        if index < 2 or values[index - 2] <= values[index]:
            values[index - 1] = values[index]
        else:
            values[index] = values[index - 1]
    return True

def solve(data):
    return solve_non_decreasing_array(data)
