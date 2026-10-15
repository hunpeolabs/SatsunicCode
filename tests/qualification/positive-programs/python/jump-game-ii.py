"""jump-game-ii dsa-366-v1; algorithmic Python json-solve-v1."""
def solve_jump_game_ii(data):
    a = data['jumps']
    if len(a) == 1:
        return 0
    far = end = steps = 0
    for i in range(len(a) - 1):
        if i > far:
            return -1
        far = max(far, i + a[i])
        if i == end:
            if far == end:
                return -1
            steps += 1
            end = far
            if end >= len(a) - 1:
                return steps
    return -1

def solve(data):
    return solve_jump_game_ii(data)
