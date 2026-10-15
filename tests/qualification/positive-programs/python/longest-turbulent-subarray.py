"""longest-turbulent-subarray dsa-364-v1; algorithmic Python json-solve-v1."""
def solve_longest_turbulent_subarray(data):
    a = data['values']
    if not a:
        return 0
    up = down = best = 1
    for i in range(1, len(a)):
        if a[i] > a[i - 1]:
            up, down = (down + 1, 1)
        elif a[i] < a[i - 1]:
            up, down = (1, up + 1)
        else:
            up = down = 1
        best = max(best, up, down)
    return best

def solve(data):
    return solve_longest_turbulent_subarray(data)
