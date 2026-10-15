"""remove-max-number-of-edges-to-keep-graph-fully-traversable dsa-298-v1; algorithmic Python json-solve-v1."""
class Sets:

    def __init__(self, n):
        self.parent, self.size = (list(range(n)), [1] * n)

    def find(self, a):
        while self.parent[a] != a:
            self.parent[a] = self.parent[self.parent[a]]
            a = self.parent[a]
        return a

    def union(self, a, b):
        x, y = (self.find(a), self.find(b))
        if x == y:
            return False
        if self.size[x] < self.size[y]:
            x, y = (y, x)
        self.parent[y] = x
        self.size[x] += self.size[y]
        return True

def solve_remove_max_number_of_edges_to_keep_graph_fully_traversable(data):
    alice, bob, used = (Sets(data['n']), Sets(data['n']), 0)
    for kind, a, b in sorted(data['edges'], reverse=True):
        if kind == 3:
            x, y = (alice.union(a - 1, b - 1), bob.union(a - 1, b - 1))
            used += x or y
        elif kind == 1:
            used += alice.union(a - 1, b - 1)
        else:
            used += bob.union(a - 1, b - 1)
    if any((alice.find(i) != alice.find(0) or bob.find(i) != bob.find(0) for i in range(data['n']))):
        return -1
    return len(data['edges']) - used

def solve(data):
    return solve_remove_max_number_of_edges_to_keep_graph_fully_traversable(data)
