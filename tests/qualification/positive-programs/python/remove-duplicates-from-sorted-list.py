"""remove-duplicates-from-sorted-list dsa-141-v1; algorithmic Python json-solve-v1."""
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

def solve_remove_duplicates_from_sorted_list(data):
    head = make_chain(data['values'])
    node = head
    while node:
        while node.next and node.next.value == node.value:
            node.next = node.next.next
        node = node.next
    return read_chain(head)

def solve(data):
    return solve_remove_duplicates_from_sorted_list(data)
