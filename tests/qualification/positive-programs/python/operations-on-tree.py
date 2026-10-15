"""operations-on-tree dsa-203-v1; algorithmic Python json-solve-v1."""
def solve_operations_on_tree(data):
    parent, owners, result = (data['parent'], {}, [])
    children = [[] for _ in parent]
    for i, p in enumerate(parent):
        if p != -1:
            children[p].append(i)
    for op in data['operations']:
        at, user, action = (op['node'], op['user'], op['op'])
        if action == 'lock':
            ok = at not in owners
            if ok:
                owners[at] = user
        elif action == 'unlock':
            ok = owners.get(at) == user
            if ok:
                del owners[at]
        else:
            current, ok = (at, True)
            while current != -1:
                if current in owners:
                    ok = False
                    break
                current = parent[current]
            if ok:
                stack, locked = (children[at][:], [])
                while stack:
                    current = stack.pop()
                    if current in owners:
                        locked.append(current)
                    stack.extend(children[current])
                ok = bool(locked)
                if ok:
                    for current in locked:
                        del owners[current]
                    owners[at] = user
        result.append(ok)
    return result

def solve(data):
    return solve_operations_on_tree(data)
