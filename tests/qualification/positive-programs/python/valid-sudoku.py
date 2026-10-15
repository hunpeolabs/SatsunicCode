"""valid-sudoku dsa-027-v1; algorithmic Python json-solve-v1."""
def solve_valid_sudoku(data):
    rows, columns, boxes = ([set() for _ in range(9)], [set() for _ in range(9)], [set() for _ in range(9)])
    for row, values in enumerate(data['board']):
        for column, value in enumerate(values):
            if value == '.':
                continue
            box = row // 3 * 3 + column // 3
            if value in rows[row] or value in columns[column] or value in boxes[box]:
                return False
            rows[row].add(value)
            columns[column].add(value)
            boxes[box].add(value)
    return True

def solve(data):
    return solve_valid_sudoku(data)
