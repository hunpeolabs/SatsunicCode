"""sort-list dsa-156-v1; algorithmic Python json-solve-v1."""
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

def sort_chain(head):
    if not head or not head.next:
        return head
    slow, fast = (head, head.next)
    while fast and fast.next:
        slow, fast = (slow.next, fast.next.next)
    right = slow.next
    slow.next = None
    return merge_chain(sort_chain(head), sort_chain(right))

def solve_sort_list(data):
    return read_chain(sort_chain(make_chain(data['values'])))

def solve(data):
    return solve_sort_list(data)
