"""invert-binary-tree dsa-169-v1; algorithmic Python json-solve-v1."""
def solve_invert_binary_tree(data):
    return {'root': data['root'], 'nodes': [dict(n, left=n['right'], right=n['left']) for n in sorted(data['nodes'], key=lambda n: n['id'])]}

def solve(data):
    return solve_invert_binary_tree(data)
