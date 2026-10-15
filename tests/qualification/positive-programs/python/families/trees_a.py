"""Tree algorithms use explicit stacks for thousand-node valid inputs."""
from collections import deque


def tree_map(tree):
    return {node['id']: node for node in tree['nodes']}


def tree_walk(tree, order):
    nodes, result = tree_map(tree), []
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        node_id, emit = stack.pop()
        n = nodes[node_id]
        if emit:
            result.append(n['value'])
            continue
        left = [(n['left'], False)] if n['left'] is not None else []
        right = [(n['right'], False)] if n['right'] is not None else []
        if order == 'pre':
            stack.extend(right + left + [(node_id, True)])
        elif order == 'in':
            stack.extend(right + [(node_id, True)] + left)
        else:
            stack.extend([(node_id, True)] + right + left)
    return result


def tree_heights(tree):
    nodes, heights = tree_map(tree), {None: 0}
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        node_id, done = stack.pop()
        n = nodes[node_id]
        if done:
            heights[node_id] = 1 + max(heights[n['left']], heights[n['right']])
        else:
            stack.append((node_id, True))
            for child in (n['right'], n['left']):
                if child is not None:
                    stack.append((child, False))
    return heights


def tree_levels(tree):
    nodes, result = tree_map(tree), []
    level = [] if tree['root'] is None else [tree['root']]
    while level:
        result.append([nodes[i]['value'] for i in level])
        level = [child for i in level for child in (nodes[i]['left'], nodes[i]['right']) if child is not None]
    return result


def same_at(a, ar, b, br):
    am, bm, stack = tree_map(a), tree_map(b), [(ar, br)]
    while stack:
        x, y = stack.pop()
        if x is None or y is None:
            if x is not None or y is not None:
                return False
            continue
        an, bn = am[x], bm[y]
        if an['value'] != bn['value']:
            return False
        stack.extend([(an['left'], bn['left']), (an['right'], bn['right'])])
    return True


def tree_tokens(tree):
    nodes, result, stack = tree_map(tree), [], [tree['root']]
    while stack:
        node_id = stack.pop()
        if node_id is None:
            result.append(None)
        else:
            n = nodes[node_id]
            result.append(n['value'])
            stack.extend([n['right'], n['left']])
    return result


def solve_binary_tree_inorder_traversal(data):
    return tree_walk(data, 'in')


def solve_binary_tree_preorder_traversal(data):
    return tree_walk(data, 'pre')


def solve_binary_tree_postorder_traversal(data):
    return tree_walk(data, 'post')


def solve_invert_binary_tree(data):
    return {'root': data['root'], 'nodes': [dict(n, left=n['right'], right=n['left']) for n in sorted(data['nodes'], key=lambda n: n['id'])]}


def solve_maximum_depth_of_binary_tree(data):
    return tree_heights(data)[data['root']]


def solve_diameter_of_binary_tree(data):
    h = tree_heights(data)
    return max((h[n['left']] + h[n['right']] for n in data['nodes']), default=0)


def solve_balanced_binary_tree(data):
    h = tree_heights(data)
    return all(abs(h[n['left']] - h[n['right']]) <= 1 for n in data['nodes'])


def solve_same_tree(data):
    return same_at(data['a'], data['a']['root'], data['b'], data['b']['root'])


def solve_subtree_of_another_tree(data):
    if data['subtree']['root'] is None:
        return True
    haystack, needle = tree_tokens(data['tree']), tree_tokens(data['subtree'])
    prefix, matched = [0] * len(needle), 0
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


def solve_convert_sorted_array_to_binary_search_tree(data):
    values, nodes = data['values'], []
    def build(low, high):
        if low == high:
            return None
        mid, node_id = (low + high) // 2, len(nodes)
        nodes.append({'id': node_id, 'value': values[mid], 'left': None, 'right': None})
        nodes[node_id]['left'] = build(low, mid)
        nodes[node_id]['right'] = build(mid + 1, high)
        return node_id
    root = build(0, len(values))
    return {'root': root, 'nodes': nodes}


def solve_merge_two_binary_trees(data):
    a, b = data['a'], data['b']
    if a['root'] is None and b['root'] is None:
        return {'root': None, 'nodes': []}
    am, bm, queue, nodes = tree_map(a), tree_map(b), [(a['root'], b['root'])], []
    at = 0
    while at < len(queue):
        x, y = queue[at]
        an, bn = am.get(x, {}), bm.get(y, {})
        n = {'id': at, 'value': an.get('value', 0) + bn.get('value', 0), 'left': None, 'right': None}
        for side in ('left', 'right'):
            ca, cb = an.get(side), bn.get(side)
            if ca is not None or cb is not None:
                n[side] = len(queue)
                queue.append((ca, cb))
        nodes.append(n)
        at += 1
    return {'root': 0, 'nodes': nodes}


def solve_path_sum(data):
    tree, target = data['tree'], data['target']
    nodes = tree_map(tree)
    stack = [] if tree['root'] is None else [(tree['root'], 0)]
    while stack:
        node_id, total = stack.pop()
        n = nodes[node_id]
        total += n['value']
        if n['left'] is None and n['right'] is None and total == target:
            return True
        for child in (n['left'], n['right']):
            if child is not None:
                stack.append((child, total))
    return False


def solve_construct_string_from_binary_tree(data):
    nodes, pieces = tree_map(data), []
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


def solve_lowest_common_ancestor_of_a_binary_search_tree(data):
    nodes = tree_map(data['tree'])
    low, high = sorted([nodes[data['p']]['value'], nodes[data['q']]['value']])
    node_id = data['tree']['root']
    while True:
        n = nodes[node_id]
        if n['value'] > high:
            node_id = n['left']
        elif n['value'] < low:
            node_id = n['right']
        else:
            return node_id


def solve_insert_into_a_binary_search_tree(data):
    tree, value = data['tree'], data['value']
    nodes = [n.copy() for n in tree['nodes']]
    mapping = {n['id']: n for n in nodes}
    fresh = 0
    while fresh in mapping:
        fresh += 1
    nodes.append({'id': fresh, 'value': value, 'left': None, 'right': None})
    if tree['root'] is None:
        return {'root': fresh, 'nodes': nodes}
    at = tree['root']
    while True:
        n = mapping[at]
        side = 'left' if value < n['value'] else 'right'
        if n[side] is None:
            n[side] = fresh
            break
        at = n[side]
    return {'root': tree['root'], 'nodes': nodes}


def solve_delete_node_in_a_bst(data):
    mapping = {n['id']: n.copy() for n in data['tree']['nodes']}
    root, at, parent, side = data['tree']['root'], data['tree']['root'], None, 'left'
    while at is not None and mapping[at]['value'] != data['key']:
        parent = mapping[at]
        side = 'left' if data['key'] < parent['value'] else 'right'
        at = parent[side]
    if at is not None:
        n = mapping[at]
        if n['left'] is not None and n['right'] is not None:
            successor_parent, successor_id, successor_side = n, n['right'], 'right'
            while mapping[successor_id]['left'] is not None:
                successor_parent = mapping[successor_id]
                successor_id, successor_side = successor_parent['left'], 'left'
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


def solve_binary_tree_level_order_traversal(data):
    return tree_levels(data)


def solve_binary_tree_right_side_view(data):
    return [row[-1] for row in tree_levels(data)]


def solve_minimum_distance_between_bst_nodes(data):
    a = tree_walk(data, 'in')
    return min(a[i] - a[i - 1] for i in range(1, len(a)))


def solve_symmetric_tree(data):
    if data['root'] is None:
        return True
    nodes = tree_map(data)
    root = nodes[data['root']]
    stack = [(root['left'], root['right'])]
    while stack:
        x, y = stack.pop()
        if x is None or y is None:
            if x is not None or y is not None:
                return False
        else:
            a, b = nodes[x], nodes[y]
            if a['value'] != b['value']:
                return False
            stack.extend([(a['left'], b['right']), (a['right'], b['left'])])
    return True


def solve_minimum_time_to_collect_all_apples_in_a_tree(data):
    graph, parent, order = [[] for _ in range(data['n'])], [-1] * data['n'], [0]
    for a, b in data['edges']:
        graph[a].append(b)
        graph[b].append(a)
    parent[0] = 0
    for at in order:
        for child in graph[at]:
            if parent[child] == -1:
                parent[child] = at
                order.append(child)
    needed, total = data['hasApple'][:], 0
    for at in reversed(order[1:]):
        if needed[at]:
            total += 2
            needed[parent[at]] = True
    return total


def solve_binary_tree_zigzag_level_order_traversal(data):
    return [row[::-1] if i % 2 else row for i, row in enumerate(tree_levels(data))]


def solve_construct_quad_tree(data):
    grid, nodes = data['grid'], []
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
