"""implement-trie-prefix-tree dsa-211-v1; algorithmic Python json-solve-v1."""
def trie_insert(root, word):
    node = root
    for char in word:
        node = node.setdefault(char, {})
    node[''] = word

def trie_find(root, text):
    node = root
    for char in text:
        if char not in node:
            return None
        node = node[char]
    return node

def solve_implement_trie_prefix_tree(data):
    root, result = ({}, [])
    for op in data['operations']:
        if op['op'] == 'insert':
            trie_insert(root, op['word'])
            result.append(None)
        elif op['op'] == 'search':
            node = trie_find(root, op['word'])
            result.append(node is not None and node.get('') == op['word'])
        else:
            result.append(trie_find(root, op['prefix']) is not None)
    return result

def solve(data):
    return solve_implement_trie_prefix_tree(data)
