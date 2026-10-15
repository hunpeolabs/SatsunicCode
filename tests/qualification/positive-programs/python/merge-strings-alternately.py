"""merge-strings-alternately dsa-064-v1; algorithmic Python json-solve-v1."""
def solve_merge_strings_alternately(data):
    a, b = (data['a'], data['b'])
    return ''.join((a[i:i + 1] + b[i:i + 1] for i in range(max(len(a), len(b)))))

def solve(data):
    return solve_merge_strings_alternately(data)
