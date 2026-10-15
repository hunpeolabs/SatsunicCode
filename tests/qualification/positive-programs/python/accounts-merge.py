"""accounts-merge dsa-274-v1; algorithmic Python json-solve-v1."""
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

def solve_accounts_merge(data):
    accounts, owners = (data['accounts'], {})
    sets = Sets(len(accounts))
    for i, account in enumerate(accounts):
        for email in account['emails']:
            if email in owners:
                sets.union(i, owners[email])
            else:
                owners[email] = i
    groups = {}
    for i, account in enumerate(accounts):
        group = groups.setdefault(sets.find(i), {'name': account['name'], 'emails': set()})
        group['emails'].update(account['emails'])
    result = [{'name': g['name'], 'emails': sorted(g['emails'])} for g in groups.values()]
    return sorted(result, key=lambda g: (g['name'], g['emails']))

def solve(data):
    return solve_accounts_merge(data)
