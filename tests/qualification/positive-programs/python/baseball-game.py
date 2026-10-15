"""baseball-game dsa-095-v1; algorithmic Python json-solve-v1."""
def solve_baseball_game(data):
    active = []
    for token in data['rounds']:
        if token == 'C':
            active.pop()
        elif token == 'D':
            active.append(active[-1] * 2)
        elif token == '+':
            active.append(active[-1] + active[-2])
        else:
            active.append(int(token))
    return sum(active)

def solve(data):
    return solve_baseball_game(data)
