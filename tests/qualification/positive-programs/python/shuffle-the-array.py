"""shuffle-the-array dsa-416-v1; algorithmic Python json-solve-v1."""
def solve_shuffle_the_array(data):
    a, n = (data['values'], data['n'])
    return [v for i in range(n) for v in (a[i], a[n + i])]

def solve(data):
    return solve_shuffle_the_array(data)
