"""subtree-of-another-tree dsa-174-v1; algorithmic Python json-solve-v1."""
def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}

def tree_tokens(tree):
    nodes, result, stack = (tree_map(tree), [], [tree['root']])
    while stack:
        node_id = stack.pop()
        if node_id is None:
            result.append(None)
        else:
            n = nodes[node_id]
            result.append(n['value'])
            stack.extend([n['right'], n['left']])
    return result

def solve_subtree_of_another_tree(data):
    if data['subtree']['root'] is None:
        return True
    haystack, needle = (tree_tokens(data['tree']), tree_tokens(data['subtree']))
    prefix, matched = ([0] * len(needle), 0)
    for i in range(1, len(needle)):
        while matched and needle[i] != needle[matched]:
            matched = prefix[matched - 1]
        if needle[i] == needle[matched]:
            matched += 1
        prefix[i] = matched
    matched = 0
    for token in haystack:
        while matched and token != needle[matched]:
            matched = prefix[matched - 1]
        if token == needle[matched]:
            matched += 1
        if matched == len(needle):
            return True
    return False

def solve(data):
    return solve_subtree_of_another_tree(data)
