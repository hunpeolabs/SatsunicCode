"""convert-sorted-array-to-binary-search-tree dsa-175-v1; algorithmic Python json-solve-v1."""
def solve_convert_sorted_array_to_binary_search_tree(data):
    values, nodes = (data['values'], [])

    def build(low, high):
        if low == high:
            return None
        mid, node_id = ((low + high) // 2, len(nodes))
        nodes.append({'id': node_id, 'value': values[mid], 'left': None, 'right': None})
        nodes[node_id]['left'] = build(low, mid)
        nodes[node_id]['right'] = build(mid + 1, high)
        return node_id
    root = build(0, len(values))
    return {'root': root, 'nodes': nodes}

def solve(data):
    return solve_convert_sorted_array_to_binary_search_tree(data)
