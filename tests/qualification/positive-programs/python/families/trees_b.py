"""Tree algorithms with iterative traversal and exact integer serialization."""
from collections import deque, defaultdict
from functools import lru_cache
import re


def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}


def postorder(tree):
    nodes, result = tree_map(tree), []
    stack = [] if tree['root'] is None else [(tree['root'], False)]
    while stack:
        at, done = stack.pop()
        if done:
            result.append(at)
        else:
            stack.append((at, True))
            for child in (nodes[at]['right'], nodes[at]['left']):
                if child is not None:
                    stack.append((child, False))
    return result


def inorder_nodes(tree):
    nodes, stack, result, at = tree_map(tree), [], [], tree['root']
    while at is not None or stack:
        while at is not None:
            stack.append(at)
            at = nodes[at]['left']
        at = stack.pop()
        result.append(at)
        at = nodes[at]['right']
    return result


def solve_find_duplicate_subtrees(data):
    tree = data['tree']
    nodes, intern, codes, groups = tree_map(tree), {}, {None: 0}, defaultdict(list)
    for at in postorder(tree):
        n = nodes[at]
        key = (n['value'], codes[n['left']], codes[n['right']])
        if key not in intern:
            intern[key] = len(intern) + 1
        codes[at] = intern[key]
        groups[codes[at]].append(at)
    return sorted(min(group) for group in groups.values() if len(group) > 1)


def solve_check_completeness_of_a_binary_tree(data):
    tree, gap = data['tree'], False
    nodes, queue = tree_map(tree), deque([tree['root']])
    while queue:
        at = queue.popleft()
        if at is None:
            gap = True
        elif gap:
            return False
        else:
            queue.extend([nodes[at]['left'], nodes[at]['right']])
    return True


def construct_traversals(data, post=False):
    sequence = data['postorder'][::-1] if post else data['preorder']
    positions = {v: i for i, v in enumerate(data['inorder'])}
    nodes, stack, cursor, root = [], [(0, len(sequence) - 1, None, None)], 0, None
    while stack:
        low, high, parent, side = stack.pop()
        if low > high:
            continue
        value = sequence[cursor]
        cursor += 1
        mid, at = positions[value], len(nodes)
        nodes.append({'id': at, 'value': value, 'left': None, 'right': None})
        if parent is None:
            root = at
        else:
            nodes[parent][side] = at
        left, right = (low, mid - 1, at, 'left'), (mid + 1, high, at, 'right')
        stack.extend([left, right] if post else [right, left])
    return {'root': root, 'nodes': nodes}


def solve_construct_binary_tree_from_inorder_and_postorder_traversal(data):
    return construct_traversals(data, True)


def solve_construct_binary_tree_from_preorder_and_inorder_traversal(data):
    return construct_traversals(data)


def solve_maximum_width_of_binary_tree(data):
    tree = data['tree']
    nodes, best = tree_map(tree), 0
    level = [] if tree['root'] is None else [(tree['root'], 0)]
    while level:
        best = max(best, level[-1][1] - level[0][1] + 1)
        base, following = level[0][1], []
        for at, position in level:
            n, pos = nodes[at], position - base
            if n['left'] is not None:
                following.append((n['left'], pos * 2))
            if n['right'] is not None:
                following.append((n['right'], pos * 2 + 1))
        level = following
    return str(best)


def solve_time_needed_to_inform_all_employees(data):
    children = [[] for _ in data['manager']]
    for i, p in enumerate(data['manager']):
        if p != -1:
            children[p].append(i)
    stack, best = [(data['head'], 0)], 0
    while stack:
        employee, arrival = stack.pop()
        best = max(best, arrival)
        stack.extend((child, arrival + data['informTime'][employee]) for child in children[employee])
    return best


def solve_count_good_nodes_in_binary_tree(data):
    tree = data['tree']
    nodes, stack, count = tree_map(tree), [(tree['root'], float('-inf'))], 0
    while stack:
        at, greatest = stack.pop()
        if at is None:
            continue
        n = nodes[at]
        count += n['value'] >= greatest
        greatest = max(greatest, n['value'])
        stack.extend([(n['left'], greatest), (n['right'], greatest)])
    return count


def solve_validate_binary_search_tree(data):
    tree = data['tree']
    nodes, stack = tree_map(tree), [(tree['root'], float('-inf'), float('inf'))]
    while stack:
        at, low, high = stack.pop()
        if at is None:
            continue
        n = nodes[at]
        if not low < n['value'] < high:
            return False
        stack.extend([(n['left'], low, n['value']), (n['right'], n['value'], high)])
    return True


def solve_kth_smallest_element_in_a_bst(data):
    return tree_map(data['tree'])[inorder_nodes(data['tree'])[data['k'] - 1]]['value']


def solve_unique_binary_search_trees(data):
    count = 1
    for i in range(data['n']):
        count = count * 2 * (2 * i + 1) // (i + 2)
    return str(count)


def solve_unique_binary_search_trees_ii(data):
    @lru_cache(None)
    def all_trees(low, high):
        if low > high:
            return ('#',)
        return tuple(str(root) + ',' + left + ',' + right for root in range(low, high + 1) for left in all_trees(low, root - 1) for right in all_trees(root + 1, high))
    return sorted(all_trees(1, data['n']))


def solve_sum_root_to_leaf_numbers(data):
    tree = data['tree']
    nodes, stack, total = tree_map(tree), [(tree['root'], 0)], 0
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


def solve_house_robber_iii(data):
    tree = data['tree']
    nodes, values = tree_map(tree), {None: (0, 0)}
    for at in postorder(tree):
        n = nodes[at]
        left, right = values[n['left']], values[n['right']]
        values[at] = (max(left) + max(right), n['value'] + left[0] + right[0])
    return max(values[tree['root']])


def solve_flip_equivalent_binary_trees(data):
    intern = {}
    def signature(tree):
        nodes, codes = tree_map(tree), {None: 0}
        for at in postorder(tree):
            n = nodes[at]
            x, y = sorted([codes[n['left']], codes[n['right']]])
            key = (n['value'], x, y)
            if key not in intern:
                intern[key] = len(intern) + 1
            codes[at] = intern[key]
        return codes[tree['root']]
    return signature(data['a']) == signature(data['b'])


def solve_operations_on_tree(data):
    parent, owners, result = data['parent'], {}, []
    children = [[] for _ in parent]
    for i, p in enumerate(parent):
        if p != -1:
            children[p].append(i)
    for op in data['operations']:
        at, user, action = op['node'], op['user'], op['op']
        if action == 'lock':
            ok = at not in owners
            if ok:
                owners[at] = user
        elif action == 'unlock':
            ok = owners.get(at) == user
            if ok:
                del owners[at]
        else:
            current, ok = at, True
            while current != -1:
                if current in owners:
                    ok = False
                    break
                current = parent[current]
            if ok:
                stack, locked = children[at][:], []
                while stack:
                    current = stack.pop()
                    if current in owners:
                        locked.append(current)
                    stack.extend(children[current])
                ok = bool(locked)
                if ok:
                    for current in locked:
                        del owners[current]
                    owners[at] = user
        result.append(ok)
    return result


def solve_all_possible_full_binary_trees(data):
    @lru_cache(None)
    def all_trees(count):
        if count == 1:
            return ('0,#,#',)
        if count % 2 == 0:
            return ()
        return tuple('0,' + left + ',' + right for size in range(1, count, 2) for left in all_trees(size) for right in all_trees(count - size - 1))
    return sorted(all_trees(data['n']))


def solve_find_bottom_left_tree_value(data):
    tree = data['tree']
    nodes, level, result = tree_map(tree), [tree['root']], None
    while level:
        result = nodes[level[0]]['value']
        level = [child for at in level for child in (nodes[at]['left'], nodes[at]['right']) if child is not None]
    return result


def solve_trim_a_binary_search_tree(data):
    tree, low, high = data['tree'], data['low'], data['high']
    nodes = tree_map(tree)
    def surviving(at):
        while at is not None:
            n = nodes[at]
            if n['value'] < low:
                at = n['right']
            elif n['value'] > high:
                at = n['left']
            else:
                return at
        return None
    return {'root': surviving(tree['root']), 'nodes': [dict(n, left=surviving(n['left']), right=surviving(n['right'])) for n in sorted(tree['nodes'], key=lambda n: n['id']) if low <= n['value'] <= high]}


def solve_binary_search_tree_iterator(data):
    tree, result = data['tree'], []
    nodes, stack = tree_map(tree), []
    def push_left(at):
        while at is not None:
            stack.append(at)
            at = nodes[at]['left']
    push_left(tree['root'])
    for op in data['operations']:
        if op == 'hasNext':
            result.append(bool(stack))
        elif stack:
            n = nodes[stack.pop()]
            result.append(n['value'])
            push_left(n['right'])
        else:
            result.append(None)
    return result


def solve_convert_bst_to_greater_tree(data):
    tree, total, result = data['tree'], 0, []
    nodes = tree_map(tree)
    for at in reversed(inorder_nodes(tree)):
        total += nodes[at]['value']
        result.append([at, total])
    return sorted(result)


def solve_binary_tree_maximum_path_sum(data):
    tree = data['tree']
    nodes, gains, best = tree_map(tree), {None: 0}, float('-inf')
    for at in postorder(tree):
        n = nodes[at]
        left, right = max(0, gains[n['left']]), max(0, gains[n['right']])
        best = max(best, n['value'] + left + right)
        gains[at] = n['value'] + max(left, right)
    return best


def encode_tree(tree):
    nodes, stack, tokens = tree_map(tree), [tree['root']], []
    while stack:
        at = stack.pop()
        if at is None:
            tokens.append('#')
        else:
            n = nodes[at]
            tokens.append(str(n['value']))
            stack.extend([n['right'], n['left']])
    return 'T1|' + ','.join(tokens)


def decode_tree(encoded):
    if not encoded.startswith('T1|'):
        return None
    nodes, slots, root = [], [(None, 'left')], None
    for token in encoded[3:].split(','):
        if not slots:
            return None
        parent, side = slots.pop()
        if token == '#':
            continue
        if re.fullmatch(r'(?:0|-?[1-9][0-9]*)', token) is None or len(token) > 8:
            return None
        value = int(token)
        if abs(value) > 1000000 or len(nodes) >= 1000:
            return None
        at = len(nodes)
        nodes.append({'id': at, 'value': value, 'left': None, 'right': None})
        if parent is None:
            root = at
        else:
            nodes[parent][side] = at
        slots.extend([(at, 'right'), (at, 'left')])
    return None if slots else {'root': root, 'nodes': nodes}


def solve_serialize_and_deserialize_binary_tree(data):
    if data['op'] == 'decode':
        tree = decode_tree(data['encoded'])
        return {'ok': True, 'tree': tree} if tree is not None else {'ok': False, 'error': 'INVALID_ENCODING'}
    encoded = encode_tree(data['tree'])
    if data['op'] == 'encode':
        return {'ok': True, 'encoded': encoded}
    return {'ok': True, 'encoded': encoded, 'tree': decode_tree(encoded)}
