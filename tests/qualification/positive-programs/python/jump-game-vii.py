"""jump-game-vii dsa-367-v1; algorithmic Python json-solve-v1."""
def solve_jump_game_vii(data):
    text, minimum, maximum = (data['s'], data['minJump'], data['maxJump'])
    reachable, active = ([True] + [False] * (len(text) - 1), 0)
    for i in range(1, len(text)):
        if i >= minimum:
            active += reachable[i - minimum]
        if i > maximum:
            active -= reachable[i - maximum - 1]
        reachable[i] = text[i] == '0' and active > 0
    return reachable[-1]

def solve(data):
    return solve_jump_game_vii(data)
