"""edit-distance dsa-350-v1; algorithmic Python json-solve-v1."""
def solve_edit_distance(data):
    a, b = (data['a'], data['b'])
    previous = list(range(len(b) + 1))
    for i, char in enumerate(a, 1):
        following = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            following[j] = min(previous[j] + 1, following[j - 1] + 1, previous[j - 1] + (char != b[j - 1]))
        previous = following
    return previous[-1]

def solve(data):
    return solve_edit_distance(data)
