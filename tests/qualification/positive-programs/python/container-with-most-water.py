"""container-with-most-water dsa-073-v1; algorithmic Python json-solve-v1."""
def solve_container_with_most_water(data):
    a = data['heights']
    i, j, best = (0, len(a) - 1, 0)
    while i < j:
        best = max(best, (j - i) * min(a[i], a[j]))
        if a[i] <= a[j]:
            i += 1
        else:
            j -= 1
    return best

def solve(data):
    return solve_container_with_most_water(data)
