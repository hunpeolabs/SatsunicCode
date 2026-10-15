"""linked-list-cycle dsa-153-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def solve_linked_list_cycle(data):
    nodes = [Node(v, i) for i, v in enumerate(data['values'])]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if nodes:
        nodes[-1].next = nodes[data['tailNext']] if data['tailNext'] is not None else None
    slow = fast = nodes[0] if nodes else None
    while fast and fast.next:
        slow, fast = (slow.next, fast.next.next)
        if slow is fast:
            return True
    return False

def solve(data):
    return solve_linked_list_cycle(data)
