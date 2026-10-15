"""insertion-sort-list dsa-161-v1; algorithmic Python json-solve-v1."""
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

def solve_insertion_sort_list(data):
    dummy = Node()
    current = make_chain(data['values'])
    while current:
        following = current.next
        before = dummy
        while before.next and before.next.value <= current.value:
            before = before.next
        current.next, before.next = (before.next, current)
        current = following
    return read_chain(dummy.next)

def solve(data):
    return solve_insertion_sort_list(data)
