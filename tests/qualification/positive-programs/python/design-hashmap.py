"""design-hashmap dsa-023-v1; algorithmic Python json-solve-v1."""
def solve_design_hashmap(data):
    stored, result = ({}, [])
    for operation in data['operations']:
        key = operation['key']
        if operation['op'] == 'get':
            result.append(stored.get(key))
        else:
            if operation['op'] == 'put':
                stored[key] = operation['value']
            else:
                stored.pop(key, None)
            result.append(None)
    return result

def solve(data):
    return solve_design_hashmap(data)
