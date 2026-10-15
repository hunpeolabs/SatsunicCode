"""same-tree dsa-173-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def same_at(a, ar, b, br):
    am, bm, stack = (tree_map(a), tree_map(b), [(ar, br)])
    while stack:
        x, y = stack.pop()
        if x is None or y is None:
            if x is not None or y is not None:
                return False
            continue
        an, bn = (am[x], bm[y])
        if an['value'] != bn['value']:
            return False
        stack.extend([(an['left'], bn['left']), (an['right'], bn['right'])])
    return True

def solve_same_tree(data):
    return same_at(data['a'], data['a']['root'], data['b'], data['b']['root'])

def solve(data):
    return solve_same_tree(data)
