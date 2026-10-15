"""uncrossed-lines dsa-324-v1; algorithmic Python json-solve-v1."""
def solve_uncrossed_lines(data):
    a, b = (data['a'], data['b'])
    previous = [0] * (len(b) + 1)
    for x in a:
        following = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            following[j] = previous[j - 1] + 1 if x == b[j - 1] else max(previous[j], following[j - 1])
        previous = following
    return previous[-1]

def solve(data):
    return solve_uncrossed_lines(data)
