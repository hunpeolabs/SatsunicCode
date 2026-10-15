"""design-hashset dsa-022-v1; algorithmic Python json-solve-v1."""
def solve_design_hashset(data):
    stored, result = (set(), [])
    for operation in data['operations']:
        value = operation['value']
        if operation['op'] == 'contains':
            result.append(value in stored)
        else:
            if operation['op'] == 'add':
                stored.add(value)
            else:
                stored.discard(value)
            result.append(None)
    return result

def solve(data):
    return solve_design_hashset(data)
