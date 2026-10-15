"""car-pooling dsa-229-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_car_pooling(data):
    deltas = defaultdict(int)
    for trip in data['trips']:
        deltas[trip['start']] += trip['passengers']
        deltas[trip['end']] -= trip['passengers']
    total = 0
    for position in sorted(deltas):
        total += deltas[position]
        if total > data['capacity']:
            return False
    return True

def solve(data):
    return solve_car_pooling(data)
