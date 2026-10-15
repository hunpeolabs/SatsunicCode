"""redundant-connection dsa-271-v1; algorithmic Python json-solve-v1."""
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

def solve_redundant_connection(data):
    sets = Sets(len(data['edges']) + 1)
    for a, b in data['edges']:
        if not sets.union(a, b):
            return [a, b]
    return None

def solve(data):
    return solve_redundant_connection(data)
