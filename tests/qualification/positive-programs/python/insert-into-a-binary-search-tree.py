"""insert-into-a-binary-search-tree dsa-180-v1; algorithmic Python json-solve-v1."""
def solve_insert_into_a_binary_search_tree(data):
    tree, value = (data['tree'], data['value'])
    nodes = [n.copy() for n in tree['nodes']]
    mapping = {n['id']: n for n in nodes}
    fresh = 0
    while fresh in mapping:
        fresh += 1
    nodes.append({'id': fresh, 'value': value, 'left': None, 'right': None})
    if tree['root'] is None:
        return {'root': fresh, 'nodes': nodes}
    at = tree['root']
    while True:
        n = mapping[at]
        side = 'left' if value < n['value'] else 'right'
        if n[side] is None:
            n[side] = fresh
            break
        at = n[side]
    return {'root': tree['root'], 'nodes': nodes}

def solve(data):
    return solve_insert_into_a_binary_search_tree(data)
