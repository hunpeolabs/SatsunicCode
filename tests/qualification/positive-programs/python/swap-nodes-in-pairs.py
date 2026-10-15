"""swap-nodes-in-pairs dsa-155-v1; algorithmic Python json-solve-v1."""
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

def solve_swap_nodes_in_pairs(data):
    dummy = Node(next_node=make_chain(data['values']))
    before = dummy
    while before.next and before.next.next:
        first, second = (before.next, before.next.next)
        first.next, second.next, before.next = (second.next, first, second)
        before = first
    return read_chain(dummy.next, True)

def solve(data):
    return solve_swap_nodes_in_pairs(data)
