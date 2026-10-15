"""construct-quad-tree dsa-188-v1; algorithmic Python json-solve-v1."""
def solve_construct_quad_tree(data):
    grid, nodes = (data['grid'], [])
    n = len(grid)
    prefix = [[0] * (n + 1) for _ in range(n + 1)]
    for r in range(n):
        for c in range(n):
            prefix[r + 1][c + 1] = grid[r][c] + prefix[r][c + 1] + prefix[r + 1][c] - prefix[r][c]

    def build(r, c, size):
        total = prefix[r + size][c + size] - prefix[r][c + size] - prefix[r + size][c] + prefix[r][c]
        node_id = len(nodes)
        nodes.append({'id': node_id, 'value': 0 if total == 0 else 1 if total == size * size else None, 'children': None})
        if total not in (0, size * size):
            half = size // 2
            nodes[node_id]['children'] = [build(r, c, half), build(r, c + half, half), build(r + half, c, half), build(r + half, c + half, half)]
        return node_id
    build(0, 0, n)
    return {'root': 0, 'nodes': nodes}

def solve(data):
    return solve_construct_quad_tree(data)
