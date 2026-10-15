"""delete-node-in-a-bst dsa-181-v1; algorithmic Python json-solve-v1."""
def solve_delete_node_in_a_bst(data):
    mapping = {n['id']: n.copy() for n in data['tree']['nodes']}
    root, at, parent, side = (data['tree']['root'], data['tree']['root'], None, 'left')
    while at is not None and mapping[at]['value'] != data['key']:
        parent = mapping[at]
        side = 'left' if data['key'] < parent['value'] else 'right'
        at = parent[side]
    if at is not None:
        n = mapping[at]
        if n['left'] is not None and n['right'] is not None:
            successor_parent, successor_id, successor_side = (n, n['right'], 'right')
            while mapping[successor_id]['left'] is not None:
                successor_parent = mapping[successor_id]
                successor_id, successor_side = (successor_parent['left'], 'left')
            successor = mapping[successor_id]
            n['value'] = successor['value']
            successor_parent[successor_side] = successor['right']
            del mapping[successor_id]
        else:
            replacement = n['left'] if n['left'] is not None else n['right']
            if parent is None:
                root = replacement
            else:
                parent[side] = replacement
            del mapping[at]
    return {'root': root, 'nodes': list(mapping.values())}

def solve(data):
    return solve_delete_node_in_a_bst(data)
