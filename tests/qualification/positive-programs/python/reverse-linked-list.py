"""reverse-linked-list dsa-137-v1; algorithmic Python json-solve-v1."""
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

def reverse_chain(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = (head, following)
    return previous

def solve_reverse_linked_list(data):
    return read_chain(reverse_chain(make_chain(data['values'])), True)

def solve(data):
    return solve_reverse_linked_list(data)
