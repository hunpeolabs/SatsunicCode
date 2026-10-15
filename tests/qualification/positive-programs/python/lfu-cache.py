"""lfu-cache dsa-148-v1; algorithmic Python json-solve-v1."""
def solve_lfu_cache(data):
    entries, clock, result = ({}, 0, [])
    for op in data['operations']:
        clock += 1
        key = op['key']
        if op['op'] == 'get':
            if key not in entries:
                result.append(-1)
            else:
                entry = entries[key]
                entry[1] += 1
                entry[2] = clock
                result.append(entry[0])
        else:
            result.append(None)
            if not data['capacity']:
                continue
            if key in entries:
                entries[key] = [op['value'], entries[key][1] + 1, clock]
            else:
                if len(entries) == data['capacity']:
                    victim = min(entries, key=lambda k: (entries[k][1], entries[k][2]))
                    del entries[victim]
                entries[key] = [op['value'], 1, clock]
    return result

def solve(data):
    return solve_lfu_cache(data)
