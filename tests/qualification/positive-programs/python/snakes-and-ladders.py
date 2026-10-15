"""snakes-and-ladders dsa-262-v1; algorithmic Python json-solve-v1."""
def solve_snakes_and_ladders(data):
    board, n = (data['board'], len(data['board']))
    queue, seen = ([(1, 0)], {1})
    for at, distance in queue:
        if at == n * n:
            return distance
        for square in range(at + 1, min(at + 6, n * n) + 1):
            row, col = divmod(square - 1, n)
            jump = board[n - 1 - row][n - 1 - col if row % 2 else col]
            child = square if jump == -1 else jump
            if child not in seen:
                seen.add(child)
                queue.append((child, distance + 1))
    return -1

def solve(data):
    return solve_snakes_and_ladders(data)
