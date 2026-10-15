"""candy dsa-380-v1; algorithmic Python json-solve-v1."""
def solve_candy(data):
    a = data['values']
    left = [1] * len(a)
    for i in range(1, len(a)):
        if a[i] > a[i - 1]:
            left[i] = left[i - 1] + 1
    right, total = (1, 0)
    for i in range(len(a) - 1, -1, -1):
        right = right + 1 if i + 1 < len(a) and a[i] > a[i + 1] else 1
        total += max(left[i], right)
    return total

def solve(data):
    return solve_candy(data)
