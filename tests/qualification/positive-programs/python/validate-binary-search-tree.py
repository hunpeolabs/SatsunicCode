"""validate-binary-search-tree dsa-195-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_validate_binary_search_tree(data):
    tree = data['tree']
    nodes, stack = (tree_map(tree), [(tree['root'], float('-inf'), float('inf'))])
    while stack:
        at, low, high = stack.pop()
        if at is None:
            continue
        n = nodes[at]
        if not low < n['value'] < high:
            return False
        stack.extend([(n['left'], low, n['value']), (n['right'], n['value'], high)])
    return True

def solve(data):
    return solve_validate_binary_search_tree(data)
