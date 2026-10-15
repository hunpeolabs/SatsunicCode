"""palindrome-linked-list dsa-139-v1; algorithmic Python json-solve-v1."""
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

def solve_palindrome_linked_list(data):
    head = make_chain(data['values'])
    slow = fast = head
    while fast and fast.next:
        slow, fast = (slow.next, fast.next.next)
    back = reverse_chain(slow)
    while back:
        if head.value != back.value:
            return False
        head, back = (head.next, back.next)
    return True

def solve(data):
    return solve_palindrome_linked_list(data)
