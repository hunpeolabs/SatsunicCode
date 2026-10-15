"""isomorphic-strings dsa-013-v1; algorithmic Python json-solve-v1."""
def solve_isomorphic_strings(data):
    left, right = (data['a'], data['b'])
    if len(left) != len(right):
        return False
    forward, backward = ({}, {})
    for a, b in zip(left, right):
        if a in forward and forward[a] != b or (b in backward and backward[b] != a):
            return False
        forward[a], backward[b] = (b, a)
    return True

def solve(data):
    return solve_isomorphic_strings(data)
