"""design-linked-list dsa-150-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def read_chain(head, identities=False):
    result = []
    while head:
        result.append(head.id if identities else head.value)
        head = head.next
    return result

def solve_design_linked_list(data):
    dummy, size, result = (Node(), 0, [])
    for op in data['operations']:
        action = op['op']
        if action == 'get':
            i = op['index']
            node = dummy.next
            if i < 0 or i >= size:
                result.append(-1)
            else:
                for _ in range(i):
                    node = node.next
                result.append(node.value)
            continue
        result.append(None)
        if action == 'deleteIndex':
            i = op['index']
            if 0 <= i < size:
                before = dummy
                for _ in range(i):
                    before = before.next
                before.next = before.next.next
                size -= 1
        else:
            i = 0 if action == 'addHead' else size if action == 'addTail' else max(0, op['index'])
            if i <= size:
                before = dummy
                for _ in range(i):
                    before = before.next
                before.next = Node(op['value'], next_node=before.next)
                size += 1
    return {'results': result, 'values': read_chain(dummy.next)}

def solve(data):
    return solve_design_linked_list(data)
