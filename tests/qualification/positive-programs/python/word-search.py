"""word-search dsa-240-v1; algorithmic Python json-solve-v1."""
def solve_word_search(data):
    board, word = (data['board'], data['word'])
    rows, columns = (len(board), len(board[0]) if board else 0)
    used = set()

    def visit(r, c, i):
        if not 0 <= r < rows or not 0 <= c < columns or (r, c) in used or (board[r][c] != word[i]):
            return False
        if i == len(word) - 1:
            return True
        used.add((r, c))
        found = any((visit(nr, nc, i + 1) for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1))))
        used.remove((r, c))
        return found
    return any((visit(r, c, 0) for r in range(rows) for c in range(columns)))

def solve(data):
    return solve_word_search(data)
