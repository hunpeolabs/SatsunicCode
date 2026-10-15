"""is-graph-bipartite dsa-283-v1; algorithmic Python json-solve-v1."""
def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def solve_is_graph_bipartite(data):
    graph, colors = (adjacency(data['n'], data['edges']), [-1] * data['n'])
    for start in range(data['n']):
        if colors[start] != -1:
            continue
        colors[start], queue = (0, [start])
        for at in queue:
            for child in graph[at]:
                if colors[child] == colors[at]:
                    return False
                if colors[child] == -1:
                    colors[child] = 1 - colors[at]
                    queue.append(child)
    return True

def solve(data):
    return solve_is_graph_bipartite(data)
