"""reverse-linked-list-ii dsa-159-v1; algorithmic Python json-solve-v1."""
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

def solve_reverse_linked_list_ii(data):
    dummy = Node(next_node=make_chain(data['values']))
    before = dummy
    for _ in range(data['left'] - 1):
        before = before.next
    first = before.next
    for _ in range(data['right'] - data['left']):
        moved = first.next
        first.next = moved.next
        moved.next = before.next
        before.next = moved
    return read_chain(dummy.next, True)

def solve(data):
    return solve_reverse_linked_list_ii(data)
