"""longest-common-subsequence dsa-336-v1; algorithmic Python json-solve-v1."""
def lcs(a, b):
    previous = [0] * (len(b) + 1)
    for char in a:
        following = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            following[j] = previous[j - 1] + 1 if char == b[j - 1] else max(previous[j], following[j - 1])
        previous = following
    return previous[-1]

def solve_longest_common_subsequence(data):
    return lcs(data['a'], data['b'])

def solve(data):
    return solve_longest_common_subsequence(data)
