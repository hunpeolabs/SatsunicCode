"""wiggle-sort dsa-042-v1; algorithmic Python json-solve-v1."""
def solve_wiggle_sort(data):
    values = data['values'][:]
    for index in range(1, len(values)):
        if index % 2 and values[index - 1] > values[index] or (not index % 2 and values[index - 1] < values[index]):
            values[index - 1], values[index] = (values[index], values[index - 1])
    return values

def solve(data):
    return solve_wiggle_sort(data)
