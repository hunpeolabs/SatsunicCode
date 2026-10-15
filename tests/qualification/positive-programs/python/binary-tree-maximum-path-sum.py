"""binary-tree-maximum-path-sum dsa-209-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def postorder(tree):
    nodes, result = (tree_map(tree), [])
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        at, done = stack.pop()
        if done:
            result.append(at)
        else:
            stack.append((at, True))
            for child in (nodes[at]['right'], nodes[at]['left']):
                if child is not None:
                    stack.append((child, False))
    return result

def solve_binary_tree_maximum_path_sum(data):
    tree = data['tree']
    nodes, gains, best = (tree_map(tree), {None: 0}, float('-inf'))
    for at in postorder(tree):
        n = nodes[at]
        left, right = (max(0, gains[n['left']]), max(0, gains[n['right']]))
        best = max(best, n['value'] + left + right)
        gains[at] = n['value'] + max(left, right)
    return best

def solve(data):
    return solve_binary_tree_maximum_path_sum(data)
