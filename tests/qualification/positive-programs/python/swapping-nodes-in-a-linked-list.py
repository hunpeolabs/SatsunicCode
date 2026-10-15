"""swapping-nodes-in-a-linked-list dsa-147-v1; algorithmic Python json-solve-v1."""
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

def solve_swapping_nodes_in_a_linked_list(data):
    head = make_chain(data['values'])
    first = head
    for _ in range(data['k'] - 1):
        first = first.next
    lead, second = (first, head)
    while lead.next:
        lead, second = (lead.next, second.next)
    first.value, second.value = (second.value, first.value)
    return read_chain(head)

def solve(data):
    return solve_swapping_nodes_in_a_linked_list(data)
