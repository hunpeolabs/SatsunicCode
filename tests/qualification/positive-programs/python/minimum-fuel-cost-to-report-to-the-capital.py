"""minimum-fuel-cost-to-report-to-the-capital dsa-278-v1; algorithmic Python json-solve-v1."""
def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def solve_minimum_fuel_cost_to_report_to_the_capital(data):
    graph = adjacency(data['n'], data['roads'])
    parent, order, size = ([-1] * data['n'], [0], [1] * data['n'])
    parent[0] = 0
    for at in order:
        for child in graph[at]:
            if parent[child] == -1:
                parent[child] = at
                order.append(child)
    total = 0
    for at in reversed(order[1:]):
        total += (size[at] + data['seats'] - 1) // data['seats']
        size[parent[at]] += size[at]
    return total

def solve(data):
    return solve_minimum_fuel_cost_to_report_to_the_capital(data)
