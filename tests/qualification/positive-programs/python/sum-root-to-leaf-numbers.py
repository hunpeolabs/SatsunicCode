"""sum-root-to-leaf-numbers dsa-200-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_sum_root_to_leaf_numbers(data):
    tree = data['tree']
    nodes, stack, total = (tree_map(tree), [(tree['root'], 0)], 0)
    while stack:
        at, prefix = stack.pop()
        if at is None:
            continue
        n = nodes[at]
        current = prefix * 10 + n['value']
        if n['left'] is None and n['right'] is None:
            total += current
        else:
            stack.extend([(n['left'], current), (n['right'], current)])
    return str(total)

def solve(data):
    return solve_sum_root_to_leaf_numbers(data)
