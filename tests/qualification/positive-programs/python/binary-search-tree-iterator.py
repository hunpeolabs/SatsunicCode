"""binary-search-tree-iterator dsa-207-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_binary_search_tree_iterator(data):
    tree, result = (data['tree'], [])
    nodes, stack = (tree_map(tree), [])

    def push_left(at):
        while at is not None:
            stack.append(at)
            at = nodes[at]['left']
    push_left(tree['root'])
    for op in data['operations']:
        if op == 'hasNext':
            result.append(bool(stack))
        elif stack:
            n = nodes[stack.pop()]
            result.append(n['value'])
            push_left(n['right'])
        else:
            result.append(None)
    return result

def solve(data):
    return solve_binary_search_tree_iterator(data)
