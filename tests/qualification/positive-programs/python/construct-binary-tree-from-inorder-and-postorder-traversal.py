"""construct-binary-tree-from-inorder-and-postorder-traversal dsa-191-v1; algorithmic Python json-solve-v1."""
def construct_traversals(data, post=False):
    sequence = data['postorder'][::-1] if post else data['preorder']
    positions = {v: i for i, v in enumerate(data['inorder'])}
    nodes, stack, cursor, root = ([], [(0, len(sequence) - 1, None, None)], 0, None)
    while stack:
        low, high, parent, side = stack.pop()
        if low > high:
            continue
        value = sequence[cursor]
        cursor += 1
        mid, at = (positions[value], len(nodes))
        nodes.append({'id': at, 'value': value, 'left': None, 'right': None})
        if parent is None:
            root = at
        else:
            nodes[parent][side] = at
        left, right = ((low, mid - 1, at, 'left'), (mid + 1, high, at, 'right'))
        stack.extend([left, right] if post else [right, left])
    return {'root': root, 'nodes': nodes}

def solve_construct_binary_tree_from_inorder_and_postorder_traversal(data):
    return construct_traversals(data, True)

def solve(data):
    return solve_construct_binary_tree_from_inorder_and_postorder_traversal(data)
