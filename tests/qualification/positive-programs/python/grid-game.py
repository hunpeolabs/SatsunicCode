"""grid-game dsa-039-v1; algorithmic Python json-solve-v1."""
def solve_grid_game(data):
    top, bottom = data['grid']
    remaining, prefix, best = (sum(top), 0, None)
    for index, value in enumerate(top):
        remaining -= value
        score = max(remaining, prefix)
        best = score if best is None else min(best, score)
        prefix += bottom[index]
    return best

def solve(data):
    return solve_grid_game(data)
