"""count-good-nodes-in-binary-tree dsa-194-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_count_good_nodes_in_binary_tree(data):
    tree = data['tree']
    nodes, stack, count = (tree_map(tree), [(tree['root'], float('-inf'))], 0)
    while stack:
        at, greatest = stack.pop()
        if at is None:
            continue
        n = nodes[at]
        count += n['value'] >= greatest
        greatest = max(greatest, n['value'])
        stack.extend([(n['left'], greatest), (n['right'], greatest)])
    return count

def solve(data):
    return solve_count_good_nodes_in_binary_tree(data)
