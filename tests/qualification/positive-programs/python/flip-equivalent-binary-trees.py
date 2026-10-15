"""flip-equivalent-binary-trees dsa-202-v1; algorithmic Python json-solve-v1."""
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

def solve_flip_equivalent_binary_trees(data):
    intern = {}

    def signature(tree):
        nodes, codes = (tree_map(tree), {None: 0})
        for at in postorder(tree):
            n = nodes[at]
            x, y = sorted([codes[n['left']], codes[n['right']]])
            key = (n['value'], x, y)
            if key not in intern:
                intern[key] = len(intern) + 1
            codes[at] = intern[key]
        return codes[tree['root']]
    return signature(data['a']) == signature(data['b'])

def solve(data):
    return solve_flip_equivalent_binary_trees(data)
