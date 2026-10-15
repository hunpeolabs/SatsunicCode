"""shortest-path-with-alternating-colors dsa-277-v1; algorithmic Python json-solve-v1."""
def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def solve_shortest_path_with_alternating_colors(data):
    graph = [adjacency(data['n'], data['redEdges'], True), adjacency(data['n'], data['blueEdges'], True)]
    distance, queue = ([[-1, -1] for _ in range(data['n'])], [(0, 0), (0, 1)])
    distance[0] = [0, 0]
    for at, last in queue:
        color = 1 - last
        for child in graph[color][at]:
            if distance[child][color] == -1:
                distance[child][color] = distance[at][last] + 1
                queue.append((child, color))
    return [min((v for v in row if v >= 0), default=-1) for row in distance]

def solve(data):
    return solve_shortest_path_with_alternating_colors(data)
