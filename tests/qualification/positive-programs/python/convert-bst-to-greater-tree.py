"""convert-bst-to-greater-tree dsa-208-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def inorder_nodes(tree):
    nodes, stack, result, at = (tree_map(tree), [], [], tree['root'])
    while at is not None or stack:
        while at is not None:
            stack.append(at)
            at = nodes[at]['left']
        at = stack.pop()
        result.append(at)
        at = nodes[at]['right']
    return result

def solve_convert_bst_to_greater_tree(data):
    tree, total, result = (data['tree'], 0, [])
    nodes = tree_map(tree)
    for at in reversed(inorder_nodes(tree)):
        total += nodes[at]['value']
        result.append([at, total])
    return sorted(result)

def solve(data):
    return solve_convert_bst_to_greater_tree(data)
