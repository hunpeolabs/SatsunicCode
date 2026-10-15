"""maximum-twin-sum-of-a-linked-list dsa-145-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def make_chain(values):
    nodes = [Node(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return nodes[0] if nodes else None

def reverse_chain(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = (head, following)
    return previous

def solve_maximum_twin_sum_of_a_linked_list(data):
    head = make_chain(data['values'])
    slow = fast = head
    while fast and fast.next:
        slow, fast = (slow.next, fast.next.next)
    back = reverse_chain(slow)
    best = float('-inf')
    while back:
        best = max(best, head.value + back.value)
        head, back = (head.next, back.next)
    return best

def solve(data):
    return solve_maximum_twin_sum_of_a_linked_list(data)
