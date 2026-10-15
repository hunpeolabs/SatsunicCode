"""check-if-move-is-legal dsa-268-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def solve_check_if_move_is_legal(data):
    board, row, col, color = (data['board'], data['row'], data['column'], data['color'])
    opponent = 'B' if color == 'W' else 'W'
    for dr, dc in EIGHT:
        r, c, count = (row + dr, col + dc, 0)
        while 0 <= r < 8 and 0 <= c < 8 and (board[r][c] == opponent):
            r, c, count = (r + dr, c + dc, count + 1)
        if count and 0 <= r < 8 and (0 <= c < 8) and (board[r][c] == color):
            return True
    return False

def solve(data):
    return solve_check_if_move_is_legal(data)
