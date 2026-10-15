"""number-of-good-paths dsa-297-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict, Counter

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

def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def solve_number_of_good_paths(data):
    values, graph = (data['values'], adjacency(len(data['values']), data['edges']))
    sets, groups, count = (Sets(len(values)), defaultdict(list), len(values))
    for i, value in enumerate(values):
        groups[value].append(i)
    for value in sorted(groups):
        for i in groups[value]:
            for child in graph[i]:
                if values[child] <= value:
                    sets.union(i, child)
        counts = Counter((sets.find(i) for i in groups[value]))
        count += sum((c * (c - 1) // 2 for c in counts.values()))
    return count

def solve(data):
    return solve_number_of_good_paths(data)
