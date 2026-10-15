"""time-based-key-value-store dsa-130-v1; algorithmic Python json-solve-v1."""
from bisect import bisect_right
from collections import defaultdict

def solve_time_based_key_value_store(data):
    store, times, result = (defaultdict(list), defaultdict(list), [])
    for op in data['operations']:
        key = op['key']
        if op['type'] == 'set':
            times[key].append(op['timestamp'])
            store[key].append(op['value'])
            result.append(None)
        else:
            i = bisect_right(times[key], op['timestamp'])
            result.append(store[key][i - 1] if i else '')
    return result

def solve(data):
    return solve_time_based_key_value_store(data)
