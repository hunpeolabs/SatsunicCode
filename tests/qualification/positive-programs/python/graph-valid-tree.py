"""graph-valid-tree dsa-273-v1; algorithmic Python json-solve-v1."""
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

def solve_graph_valid_tree(data):
    if data['n'] == 0 or len(data['edges']) != data['n'] - 1:
        return False
    sets = Sets(data['n'])
    return all((sets.union(a, b) for a, b in data['edges']))

def solve(data):
    return solve_graph_valid_tree(data)
