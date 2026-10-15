"""middle-of-the-linked-list dsa-142-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def make_chain(values):
    nodes = [Node(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return nodes[0] if nodes else None

def solve_middle_of_the_linked_list(data):
    slow = fast = make_chain(data['values'])
    while fast and fast.next:
        slow, fast = (slow.next, fast.next.next)
    return slow.id if slow else None

def solve(data):
    return solve_middle_of_the_linked_list(data)
