"""largest-color-value-in-a-directed-graph dsa-286-v1; algorithmic Python json-solve-v1."""
def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def solve_largest_color_value_in_a_directed_graph(data):
    colors, edges = (data['colors'], data['edges'])
    graph, degree, dp = (adjacency(len(colors), edges, True), [0] * len(colors), [[0] * 26 for _ in colors])
    for a, b in edges:
        degree[b] += 1
    queue, best = ([i for i, d in enumerate(degree) if not d], 0)
    for at in queue:
        dp[at][ord(colors[at]) - 97] += 1
        best = max(best, max(dp[at]))
        for child in graph[at]:
            dp[child] = [max(x, y) for x, y in zip(dp[child], dp[at])]
            degree[child] -= 1
            if degree[child] == 0:
                queue.append(child)
    return best if len(queue) == len(colors) else -1

def solve(data):
    return solve_largest_color_value_in_a_directed_graph(data)
