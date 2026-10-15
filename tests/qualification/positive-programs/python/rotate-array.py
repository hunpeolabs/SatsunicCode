"""rotate-array dsa-075-v1; algorithmic Python json-solve-v1."""
def solve_rotate_array(data):
    a = data['values']
    if not a:
        return []
    k = data['k'] % len(a)
    return a[-k:] + a[:-k] if k else a[:]

def solve(data):
    return solve_rotate_array(data)
