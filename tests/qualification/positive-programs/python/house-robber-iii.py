"""house-robber-iii dsa-201-v1; algorithmic Python json-solve-v1."""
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

def solve_house_robber_iii(data):
    tree = data['tree']
    nodes, values = (tree_map(tree), {None: (0, 0)})
    for at in postorder(tree):
        n = nodes[at]
        left, right = (values[n['left']], values[n['right']])
        values[at] = (max(left) + max(right), n['value'] + left[0] + right[0])
    return max(values[tree['root']])

def solve(data):
    return solve_house_robber_iii(data)
