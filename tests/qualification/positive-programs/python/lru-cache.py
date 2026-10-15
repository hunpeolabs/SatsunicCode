"""lru-cache dsa-163-v1; algorithmic Python json-solve-v1."""
from collections import OrderedDict

def solve_lru_cache(data):
    cache, result = (OrderedDict(), [])
    for op in data['operations']:
        key = op['key']
        if op['op'] == 'get':
            result.append(cache[key] if key in cache else -1)
            if key in cache:
                cache.move_to_end(key)
        else:
            result.append(None)
            if data['capacity']:
                cache[key] = op['value']
                cache.move_to_end(key)
                if len(cache) > data['capacity']:
                    cache.popitem(last=False)
    return result

def solve(data):
    return solve_lru_cache(data)
