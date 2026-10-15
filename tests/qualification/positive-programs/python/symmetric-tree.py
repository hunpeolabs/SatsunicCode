"""symmetric-tree dsa-185-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def solve_symmetric_tree(data):
    if data['root'] is None:
        return True
    nodes = tree_map(data)
    root = nodes[data['root']]
    stack = [(root['left'], root['right'])]
    while stack:
        x, y = stack.pop()
        if x is None or y is None:
            if x is not None or y is not None:
                return False
        else:
            a, b = (nodes[x], nodes[y])
            if a['value'] != b['value']:
                return False
            stack.extend([(a['left'], b['right']), (a['right'], b['left'])])
    return True

def solve(data):
    return solve_symmetric_tree(data)
