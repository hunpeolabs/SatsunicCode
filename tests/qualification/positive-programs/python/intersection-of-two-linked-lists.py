"""intersection-of-two-linked-lists dsa-143-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def solve_intersection_of_two_linked_lists(data):
    nodes = [Node(v, i) for i, v in enumerate(data['values'])]
    for i, following in enumerate(data['next']):
        nodes[i].next = nodes[following] if following is not None else None
    a = nodes[data['headA']] if data['headA'] is not None else None
    b = nodes[data['headB']] if data['headB'] is not None else None
    left, right = (a, b)
    while left is not right:
        left = left.next if left else b
        right = right.next if right else a
    return left.id if left else None

def solve(data):
    return solve_intersection_of_two_linked_lists(data)
