"""binary-tree-zigzag-level-order-traversal dsa-187-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def tree_levels(tree):
    nodes, result = (tree_map(tree), [])
    level = [] if tree['root'] is None else [tree['root']]
    while level:
        result.append([nodes[i]['value'] for i in level])
        level = [child for i in level for child in (nodes[i]['left'], nodes[i]['right']) if child is not None]
    return result

def solve_binary_tree_zigzag_level_order_traversal(data):
    return [row[::-1] if i % 2 else row for i, row in enumerate(tree_levels(data))]

def solve(data):
    return solve_binary_tree_zigzag_level_order_traversal(data)
