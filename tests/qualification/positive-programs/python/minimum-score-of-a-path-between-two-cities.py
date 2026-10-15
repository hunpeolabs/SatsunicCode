"""minimum-score-of-a-path-between-two-cities dsa-279-v1; algorithmic Python json-solve-v1."""
def adjacency(n, edges, directed=False):
    graph = [[] for _ in range(n)]
    for edge in edges:
        a, b = edge[:2]
        graph[a].append(b)
        if not directed:
            graph[b].append(a)
    return graph

def reachable(graph, start):
    seen, queue = ({start}, [start])
    for at in queue:
        for child in graph[at]:
            if child not in seen:
                seen.add(child)
                queue.append(child)
    return seen

def solve_minimum_score_of_a_path_between_two_cities(data):
    graph = adjacency(data['n'], [(a - 1, b - 1) for a, b, _ in data['roads']])
    seen = reachable(graph, 0)
    return min((w for a, b, w in data['roads'] if a - 1 in seen))

def solve(data):
    return solve_minimum_score_of_a_path_between_two_cities(data)
