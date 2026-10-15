"""word-search-ii dsa-214-v1; algorithmic Python json-solve-v1."""
def trie_insert(root, word):
    node = root
    for char in word:
        node = node.setdefault(char, {})
    node[''] = word

def solve_word_search_ii(data):
    board, root, found = (data['board'], {}, set())
    for word in data['words']:
        trie_insert(root, word)
    rows, columns = (len(board), len(board[0]) if board else 0)
    used = set()

    def visit(r, c, parent):
        if not 0 <= r < rows or not 0 <= c < columns or (r, c) in used or (board[r][c] not in parent):
            return
        node = parent[board[r][c]]
        if '' in node:
            found.add(node.pop(''))
        used.add((r, c))
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            visit(nr, nc, node)
        used.remove((r, c))
    for r in range(rows):
        for c in range(columns):
            visit(r, c, root)
    return sorted(found)

def solve(data):
    return solve_word_search_ii(data)
