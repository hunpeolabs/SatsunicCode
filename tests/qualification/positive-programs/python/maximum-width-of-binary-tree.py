"""maximum-width-of-binary-tree dsa-192-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_maximum_width_of_binary_tree(data):
    tree = data['tree']
    nodes, best = (tree_map(tree), 0)
    level = [] if tree['root'] is None else [(tree['root'], 0)]
    while level:
        best = max(best, level[-1][1] - level[0][1] + 1)
        base, following = (level[0][1], [])
        for at, position in level:
            n, pos = (nodes[at], position - base)
            if n['left'] is not None:
                following.append((n['left'], pos * 2))
            if n['right'] is not None:
                following.append((n['right'], pos * 2 + 1))
        level = following
    return str(best)

def solve(data):
    return solve_maximum_width_of_binary_tree(data)
