"""find-duplicate-subtrees dsa-189-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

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

def solve_find_duplicate_subtrees(data):
    tree = data['tree']
    nodes, intern, codes, groups = (tree_map(tree), {}, {None: 0}, defaultdict(list))
    for at in postorder(tree):
        n = nodes[at]
        key = (n['value'], codes[n['left']], codes[n['right']])
        if key not in intern:
            intern[key] = len(intern) + 1
        codes[at] = intern[key]
        groups[codes[at]].append(at)
    return sorted((min(group) for group in groups.values() if len(group) > 1))

def solve(data):
    return solve_find_duplicate_subtrees(data)
