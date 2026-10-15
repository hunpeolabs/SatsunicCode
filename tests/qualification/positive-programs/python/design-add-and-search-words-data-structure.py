"""design-add-and-search-words-data-structure dsa-212-v1; algorithmic Python json-solve-v1."""
def trie_insert(root, word):
    node = root
    for char in word:
        node = node.setdefault(char, {})
    node[''] = word

def solve_design_add_and_search_words_data_structure(data):
    root, result = ({}, [])
    for op in data['operations']:
        if op['op'] == 'addWord':
            trie_insert(root, op['word'])
            result.append(None)
        else:
            nodes = [root]
            for char in op['pattern']:
                nodes = [child for node in nodes for key, child in node.items() if key != '' and (char == '.' or key == char)]
            result.append(any(('' in node for node in nodes)))
    return result

def solve(data):
    return solve_design_add_and_search_words_data_structure(data)
