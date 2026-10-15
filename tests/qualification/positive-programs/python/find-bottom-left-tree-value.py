"""find-bottom-left-tree-value dsa-205-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_find_bottom_left_tree_value(data):
    tree = data['tree']
    nodes, level, result = (tree_map(tree), [tree['root']], None)
    while level:
        result = nodes[level[0]]['value']
        level = [child for at in level for child in (nodes[at]['left'], nodes[at]['right']) if child is not None]
    return result

def solve(data):
    return solve_find_bottom_left_tree_value(data)
