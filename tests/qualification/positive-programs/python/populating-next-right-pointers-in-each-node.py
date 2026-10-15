"""populating-next-right-pointers-in-each-node dsa-133-v1; algorithmic Python json-solve-v1."""
def solve_populating_next_right_pointers_in_each_node(data):
    nodes = {n['id']: n for n in data['nodes']}
    level = [] if data['root'] is None else [data['root']]
    next_nodes = {}
    while level:
        following = []
        for i, node_id in enumerate(level):
            next_nodes[node_id] = level[i + 1] if i + 1 < len(level) else None
            node = nodes[node_id]
            if node['left'] is not None:
                following.extend([node['left'], node['right']])
        level = following
    return [{'id': node_id, 'next': next_nodes[node_id]} for node_id in sorted(nodes)]

def solve(data):
    return solve_populating_next_right_pointers_in_each_node(data)
