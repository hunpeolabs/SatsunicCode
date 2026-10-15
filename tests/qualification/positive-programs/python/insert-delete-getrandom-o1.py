"""insert-delete-getrandom-o1 dsa-047-v1; algorithmic Python json-solve-v1."""
def solve_insert_delete_getrandom_o1(data):
    values, indices, output = ([], {}, [])
    for operation in data['operations']:
        if operation['op'] == 'random':
            output.append(values[int(operation['draw'] * len(values))] if values else None)
            continue
        value = operation['value']
        if operation['op'] == 'insert':
            if value in indices:
                output.append(False)
            else:
                indices[value] = len(values)
                values.append(value)
                output.append(True)
        elif value not in indices:
            output.append(False)
        else:
            index = indices[value]
            tail = values[-1]
            values[index], indices[tail] = (tail, index)
            values.pop()
            del indices[value]
            output.append(True)
    return output

def solve(data):
    return solve_insert_delete_getrandom_o1(data)
