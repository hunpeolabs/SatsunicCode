"""construct-string-from-binary-tree dsa-178-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def solve_construct_string_from_binary_tree(data):
    nodes, pieces = (tree_map(data), [])
    events = [] if data['root'] is None else [data['root']]
    while events:
        event = events.pop()
        if isinstance(event, str):
            pieces.append(event)
            continue
        n = nodes[event]
        pieces.append(str(n['value']))
        if n['right'] is not None:
            events.extend([')', n['right'], '('])
        if n['left'] is not None or n['right'] is not None:
            events.extend([')', n['left'] if n['left'] is not None else '', '('])
    return ''.join(pieces)

def solve(data):
    return solve_construct_string_from_binary_tree(data)
