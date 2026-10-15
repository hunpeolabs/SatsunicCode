"""rotate-list dsa-158-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def make_chain(values):
    nodes = [Node(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return nodes[0] if nodes else None

def read_chain(head, identities=False):
    result = []
    while head:
        result.append(head.id if identities else head.value)
        head = head.next
    return result

def solve_rotate_list(data):
    head = make_chain(data['values'])
    if not head:
        return []
    tail, n = (head, 1)
    while tail.next:
        tail, n = (tail.next, n + 1)
    k = data['k'] % n
    if not k:
        return read_chain(head, True)
    tail.next = head
    before = head
    for _ in range(n - k - 1):
        before = before.next
    head, before.next = (before.next, None)
    return read_chain(head, True)

def solve(data):
    return solve_rotate_list(data)
