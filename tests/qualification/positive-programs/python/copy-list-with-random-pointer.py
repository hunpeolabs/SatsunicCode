"""copy-list-with-random-pointer dsa-149-v1; algorithmic Python json-solve-v1."""
def solve_copy_list_with_random_pointer(data):
    nodes, head, order = (data['nodes'], data['head'], [])
    while head is not None:
        order.append(head)
        head = nodes[head]['next']
    positions = {node_id: i for i, node_id in enumerate(order)}
    return {'values': [nodes[i]['value'] for i in order], 'random': [positions[nodes[i]['random']] if nodes[i]['random'] is not None else None for i in order]}

def solve(data):
    return solve_copy_list_with_random_pointer(data)
