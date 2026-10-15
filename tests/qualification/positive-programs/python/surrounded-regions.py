"""surrounded-regions dsa-258-v1; algorithmic Python json-solve-v1."""
DIRECTIONS = ((1, 0), (-1, 0), (0, 1), (0, -1))
EIGHT = DIRECTIONS + ((1, 1), (1, -1), (-1, 1), (-1, -1))

def neighbors(r, c, rows, columns, diagonal=False):
    return [(r + dr, c + dc) for dr, dc in (EIGHT if diagonal else DIRECTIONS) if 0 <= r + dr < rows and 0 <= c + dc < columns]

def solve_surrounded_regions(data):
    board = data['board']
    if not board:
        return []
    rows, columns = (len(board), len(board[0]))
    safe = {(r, c) for r in range(rows) for c in range(columns) if (r in (0, rows - 1) or c in (0, columns - 1)) and board[r][c] == 'O'}
    queue = list(safe)
    for r, c in queue:
        for child in neighbors(r, c, rows, columns):
            nr, nc = child
            if board[nr][nc] == 'O' and child not in safe:
                safe.add(child)
                queue.append(child)
    return [''.join(('X' if v == 'O' and (r, c) not in safe else v for c, v in enumerate(row))) for r, row in enumerate(board)]

def solve(data):
    return solve_surrounded_regions(data)
