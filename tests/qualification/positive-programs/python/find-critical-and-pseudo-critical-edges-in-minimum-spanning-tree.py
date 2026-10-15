"""find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree dsa-299-v1; algorithmic Python json-solve-v1."""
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

def solve_find_critical_and_pseudo_critical_edges_in_minimum_spanning_tree(data):
    edges, n = (data['edges'], data['n'])
    ordered = sorted(range(len(edges)), key=lambda i: (edges[i][2], i))

    def cost(skip=-1, force=-1):
        sets, total, count = (Sets(n), 0, 0)
        if force != -1:
            a, b, w = edges[force]
            sets.union(a, b)
            total, count = (w, 1)
        for i in ordered:
            if i in (skip, force):
                continue
            a, b, w = edges[i]
            if sets.union(a, b):
                total += w
                count += 1
        return total if count == n - 1 else float('inf')
    baseline, critical, pseudo = (cost(), [], [])
    for i in range(len(edges)):
        if cost(skip=i) > baseline:
            critical.append(i)
        elif cost(force=i) == baseline:
            pseudo.append(i)
    return {'critical': critical, 'pseudoCritical': pseudo}

def solve(data):
    return solve_find_critical_and_pseudo_critical_edges_in_minimum_spanning_tree(data)
