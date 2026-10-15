"""check-completeness-of-a-binary-tree dsa-190-v1; algorithmic Python json-solve-v1."""
from collections import deque

def tree_map(tree):
    return {n['id']: n for n in tree['nodes']}

def solve_check_completeness_of_a_binary_tree(data):
    tree, gap = (data['tree'], False)
    nodes, queue = (tree_map(tree), deque([tree['root']]))
    while queue:
        at = queue.popleft()
        if at is None:
            gap = True
        elif gap:
            return False
        else:
            queue.extend([nodes[at]['left'], nodes[at]['right']])
    return True

def solve(data):
    return solve_check_completeness_of_a_binary_tree(data)
