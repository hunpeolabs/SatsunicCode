"""gas-station dsa-368-v1; algorithmic Python json-solve-v1."""
def solve_gas_station(data):
    total = tank = start = 0
    for i, (gas, cost) in enumerate(zip(data['gas'], data['cost'])):
        total += gas - cost
        tank += gas - cost
        if tank < 0:
            start, tank = (i + 1, 0)
    return -1 if total < 0 else start % len(data['gas'])

def solve(data):
    return solve_gas_station(data)
