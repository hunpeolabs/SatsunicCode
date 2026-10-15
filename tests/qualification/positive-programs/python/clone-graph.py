"""clone-graph dsa-254-v1; algorithmic Python json-solve-v1."""
def solve_clone_graph(data):
    sources = {n['id']: n for n in data['nodes']}
    if data['start'] is None:
        return {'start': None, 'nodes': []}
    queue, copies = ([data['start']], {})
    for at in queue:
        if at in copies:
            continue
        n = sources[at]
        copies[at] = {'id': at, 'value': n['value'], 'neighbors': n['neighbors'][:]}
        queue.extend((child for child in n['neighbors'] if child not in copies))
    return {'start': data['start'], 'nodes': [copies[i] for i in sorted(copies)]}

def solve(data):
    return solve_clone_graph(data)
