"""minimize-the-maximum-difference-of-pairs dsa-126-v1; algorithmic Python json-solve-v1."""
def solve_minimize_the_maximum_difference_of_pairs(data):
    a, pairs = (sorted(data['values']), data['pairs'])
    if not pairs:
        return 0
    low, high = (0, a[-1] - a[0])
    while low < high:
        diff = (low + high) // 2
        i = formed = 0
        while i + 1 < len(a):
            if a[i + 1] - a[i] <= diff:
                formed += 1
                i += 2
            else:
                i += 1
        if formed >= pairs:
            high = diff
        else:
            low = diff + 1
    return low

def solve(data):
    return solve_minimize_the_maximum_difference_of_pairs(data)
