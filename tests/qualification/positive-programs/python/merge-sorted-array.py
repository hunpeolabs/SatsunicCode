"""merge-sorted-array dsa-066-v1; algorithmic Python json-solve-v1."""
def solve_merge_sorted_array(data):
    a, b, i, j, result = (data['a'], data['b'], 0, 0, [])
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and a[i] <= b[j]):
            result.append(a[i])
            i += 1
        else:
            result.append(b[j])
            j += 1
    return result

def solve(data):
    return solve_merge_sorted_array(data)
