"""jump-game dsa-365-v1; algorithmic Python json-solve-v1."""
def solve_jump_game(data):
    reach = 0
    for i, value in enumerate(data['jumps']):
        if i > reach:
            return False
        reach = max(reach, i + value)
        if reach >= len(data['jumps']) - 1:
            return True
    return False

def solve(data):
    return solve_jump_game(data)
