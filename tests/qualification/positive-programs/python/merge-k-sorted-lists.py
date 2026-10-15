"""merge-k-sorted-lists dsa-164-v1; algorithmic Python json-solve-v1."""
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

def merge_chain(a, b):
    dummy = tail = Node()
    while a and b:
        if a.value <= b.value:
            tail.next, a = (a, a.next)
        else:
            tail.next, b = (b, b.next)
        tail = tail.next
    tail.next = a or b
    return dummy.next

def solve_merge_k_sorted_lists(data):
    heads = [make_chain(a) for a in data['lists']]
    while len(heads) > 1:
        heads = [merge_chain(heads[i], heads[i + 1] if i + 1 < len(heads) else None) for i in range(0, len(heads), 2)]
    return read_chain(heads[0] if heads else None)

def solve(data):
    return solve_merge_k_sorted_lists(data)
