"""number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold dsa-081-v1; algorithmic Python json-solve-v1."""
def solve_number_of_sub_arrays_of_size_k_and_average_greater_than_or_equal_to_threshold(data):
    a, k, target = (data['values'], data['k'], data['k'] * data['threshold'])
    total = count = 0
    for i, value in enumerate(a):
        total += value
        if i >= k:
            total -= a[i - k]
        if i >= k - 1 and total >= target:
            count += 1
    return count

def solve(data):
    return solve_number_of_sub_arrays_of_size_k_and_average_greater_than_or_equal_to_threshold(data)
