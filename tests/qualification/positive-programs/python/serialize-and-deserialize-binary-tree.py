"""serialize-and-deserialize-binary-tree dsa-210-v1; algorithmic Python json-solve-v1."""
import re

def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def encode_tree(tree):
    nodes, stack, tokens = (tree_map(tree), [tree['root']], [])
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
    nodes, slots, root = ([], [(None, 'left')], None)
    for token in encoded[3:].split(','):
        if not slots:
            return None
        parent, side = slots.pop()
        if token == '#':
            continue
        if re.fullmatch('(?:0|-?[1-9][0-9]*)', token) is None or len(token) > 8:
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

def solve(data):
    return solve_serialize_and_deserialize_binary_tree(data)
