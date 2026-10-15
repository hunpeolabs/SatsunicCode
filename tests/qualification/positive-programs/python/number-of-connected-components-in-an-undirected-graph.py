"""number-of-connected-components-in-an-undirected-graph dsa-272-v1; algorithmic Python json-solve-v1."""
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

def solve_number_of_connected_components_in_an_undirected_graph(data):
    sets, count = (Sets(data['n']), data['n'])
    for a, b in data['edges']:
        if sets.union(a, b):
            count -= 1
    return count

def solve(data):
    return solve_number_of_connected_components_in_an_undirected_graph(data)
