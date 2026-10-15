"""merge-two-binary-trees dsa-176-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def solve_merge_two_binary_trees(data):
    a, b = (data['a'], data['b'])
    if a['root'] is None and b['root'] is None:
        return {'root': None, 'nodes': []}
    am, bm, queue, nodes = (tree_map(a), tree_map(b), [(a['root'], b['root'])], [])
    at = 0
    while at < len(queue):
        x, y = queue[at]
        an, bn = (am.get(x, {}), bm.get(y, {}))
        n = {'id': at, 'value': an.get('value', 0) + bn.get('value', 0), 'left': None, 'right': None}
        for side in ('left', 'right'):
            ca, cb = (an.get(side), bn.get(side))
            if ca is not None or cb is not None:
                n[side] = len(queue)
                queue.append((ca, cb))
        nodes.append(n)
        at += 1
    return {'root': 0, 'nodes': nodes}

def solve(data):
    return solve_merge_two_binary_trees(data)
