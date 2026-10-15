"""trim-a-binary-search-tree dsa-206-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_trim_a_binary_search_tree(data):
    tree, low, high = (data['tree'], data['low'], data['high'])
    nodes = tree_map(tree)

    def surviving(at):
        while at is not None:
            n = nodes[at]
            if n['value'] < low:
                at = n['right']
            elif n['value'] > high:
                at = n['left']
            else:
                return at
        return None
    return {'root': surviving(tree['root']), 'nodes': [dict(n, left=surviving(n['left']), right=surviving(n['right'])) for n in sorted(tree['nodes'], key=lambda n: n['id']) if low <= n['value'] <= high]}

def solve(data):
    return solve_trim_a_binary_search_tree(data)
