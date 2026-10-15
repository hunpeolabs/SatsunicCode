"""minimum-distance-between-bst-nodes dsa-184-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def tree_walk(tree, order):
    nodes, result = (tree_map(tree), [])
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        node_id, emit = stack.pop()
        n = nodes[node_id]
        if emit:
            result.append(n['value'])
            continue
        left = [(n['left'], False)] if n['left'] is not None else []
        right = [(n['right'], False)] if n['right'] is not None else []
        if order == 'pre':
            stack.extend(right + left + [(node_id, True)])
        elif order == 'in':
            stack.extend(right + [(node_id, True)] + left)
        else:
            stack.extend([(node_id, True)] + right + left)
    return result

def solve_minimum_distance_between_bst_nodes(data):
    a = tree_walk(data, 'in')
    return min((a[i] - a[i - 1] for i in range(1, len(a))))

def solve(data):
    return solve_minimum_distance_between_bst_nodes(data)
