"""detonate-the-maximum-bombs dsa-285-v1; algorithmic Python json-solve-v1."""
def reachable(graph, start):
    seen, queue = ({start}, [start])
    for at in queue:
        for child in graph[at]:
            if child not in seen:
                seen.add(child)
                queue.append(child)
    return seen

def solve_detonate_the_maximum_bombs(data):
    bombs = data['bombs']
    graph = [[i for i, (a, b, _) in enumerate(bombs) if (x - a) ** 2 + (y - b) ** 2 <= radius ** 2] for x, y, radius in bombs]
    return max((len(reachable(graph, i)) for i in range(len(bombs))), default=0)

def solve(data):
    return solve_detonate_the_maximum_bombs(data)
