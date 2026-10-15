"""partition-list dsa-157-v1; algorithmic Python json-solve-v1."""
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

def solve_partition_list(data):
    low = low_tail = Node()
    high = high_tail = Node()
    head = make_chain(data['values'])
    while head:
        following = head.next
        head.next = None
        if head.value < data['pivot']:
            low_tail.next = head
            low_tail = head
        else:
            high_tail.next = head
            high_tail = head
        head = following
    low_tail.next = high.next
    return read_chain(low.next, True)

def solve(data):
    return solve_partition_list(data)
