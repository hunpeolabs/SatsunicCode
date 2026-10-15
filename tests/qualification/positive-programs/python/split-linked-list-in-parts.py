"""split-linked-list-in-parts dsa-162-v1; algorithmic Python json-solve-v1."""
class Node:

    def __init__(self, value=0, identity=-1, next_node=None):
        self.value, self.id, self.next = (value, identity, next_node)

def make_chain(values):
    nodes = [Node(v, i) for i, v in enumerate(values)]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return nodes[0] if nodes else None

def solve_split_linked_list_in_parts(data):
    head = make_chain(data['values'])
    base, extra = divmod(len(data['values']), data['parts'])
    result = []
    for i in range(data['parts']):
        part = []
        for _ in range(base + (i < extra)):
            part.append(head.id)
            head = head.next
        result.append(part)
    return result

def solve(data):
    return solve_split_linked_list_in_parts(data)
