"""reorder-list dsa-144-v1; algorithmic Python json-solve-v1."""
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

def solve_reorder_list(data):
    head = make_chain(data['values'])
    if not head:
        return []
    slow = fast = head
    while fast.next and fast.next.next:
        slow, fast = (slow.next, fast.next.next)
    back = reverse_chain(slow.next)
    slow.next = None
    front = head
    while back:
        next_front, next_back = (front.next, back.next)
        front.next, back.next = (back, next_front)
        front, back = (next_front, next_back)
    return read_chain(head, True)

def solve(data):
    return solve_reorder_list(data)
