"""diameter-of-binary-tree dsa-171-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def tree_heights(tree):
    nodes, heights = (tree_map(tree), {None: 0})
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        node_id, done = stack.pop()
        n = nodes[node_id]
        if done:
            heights[node_id] = 1 + max(heights[n['left']], heights[n['right']])
        else:
            stack.append((node_id, True))
            for child in (n['right'], n['left']):
                if child is not None:
                    stack.append((child, False))
    return heights

def solve_diameter_of_binary_tree(data):
    h = tree_heights(data)
    return max((h[n['left']] + h[n['right']] for n in data['nodes']), default=0)

def solve(data):
    return solve_diameter_of_binary_tree(data)
