"""reverse-nodes-in-k-group dsa-165-v1; algorithmic Python json-solve-v1."""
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

def solve_reverse_nodes_in_k_group(data):
    dummy = Node(next_node=make_chain(data['values']))
    before, k = (dummy, data['k'])
    while True:
        last = before
        for _ in range(k):
            last = last.next
            if last is None:
                return read_chain(dummy.next, True)
        after, first = (last.next, before.next)
        previous, current = (after, first)
        while current is not after:
            following = current.next
            current.next = previous
            previous, current = (current, following)
        before.next, before = (last, first)

def solve(data):
    return solve_reverse_nodes_in_k_group(data)
