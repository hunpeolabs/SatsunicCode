"""kth-smallest-element-in-a-bst dsa-196-v1; algorithmic Python json-solve-v1."""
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

def solve_kth_smallest_element_in_a_bst(data):
    return tree_map(data['tree'])[inorder_nodes(data['tree'])[data['k'] - 1]]['value']

def solve(data):
    return solve_kth_smallest_element_in_a_bst(data)
