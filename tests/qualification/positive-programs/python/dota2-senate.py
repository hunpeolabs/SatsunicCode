"""dota2-senate dsa-371-v1; algorithmic Python json-solve-v1."""
from collections import deque

def solve_dota2_senate(data):
    text = data['senate']
    radiant = deque((i for i, c in enumerate(text) if c == 'R'))
    dire = deque((i for i, c in enumerate(text) if c == 'D'))
    while radiant and dire:
        r, d = (radiant.popleft(), dire.popleft())
        (radiant if r < d else dire).append(min(r, d) + len(text))
    return 'Radiant' if radiant else 'Dire'

def solve(data):
    return solve_dota2_senate(data)
