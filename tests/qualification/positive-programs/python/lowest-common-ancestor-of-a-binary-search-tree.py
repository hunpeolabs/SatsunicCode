"""lowest-common-ancestor-of-a-binary-search-tree dsa-179-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def solve_lowest_common_ancestor_of_a_binary_search_tree(data):
    nodes = tree_map(data['tree'])
    low, high = sorted([nodes[data['p']]['value'], nodes[data['q']]['value']])
    node_id = data['tree']['root']
    while True:
        n = nodes[node_id]
        if n['value'] > high:
            node_id = n['left']
        elif n['value'] < low:
            node_id = n['right']
        else:
            return node_id

def solve(data):
    return solve_lowest_common_ancestor_of_a_binary_search_tree(data)
