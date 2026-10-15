"""path-sum dsa-177-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def solve_path_sum(data):
    tree, target = (data['tree'], data['target'])
    nodes = tree_map(tree)
    stack = [] if tree['root'] is None else [(tree['root'], 0)]
    while stack:
        node_id, total = stack.pop()
        n = nodes[node_id]
        total += n['value']
        if n['left'] is None and n['right'] is None and (total == target):
            return True
        for child in (n['left'], n['right']):
            if child is not None:
                stack.append((child, total))
    return False

def solve(data):
    return solve_path_sum(data)
