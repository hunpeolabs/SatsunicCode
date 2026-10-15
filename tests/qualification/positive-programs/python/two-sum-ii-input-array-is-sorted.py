"""two-sum-ii-input-array-is-sorted dsa-070-v1; algorithmic Python json-solve-v1."""
def solve_two_sum_ii_input_array_is_sorted(data):
    a, target = (data['values'], data['target'])
    i, j = (0, len(a) - 1)
    while i < j:
        total = a[i] + a[j]
        if total == target:
            while j - 1 > i and a[j - 1] == a[j]:
                j -= 1
            return [i, j]
        if total < target:
            i += 1
        else:
            j -= 1
    return None

def solve(data):
    return solve_two_sum_ii_input_array_is_sorted(data)
