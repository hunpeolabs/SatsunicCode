"""find-eventual-safe-states dsa-264-v1; algorithmic Python json-solve-v1."""
def solve_find_eventual_safe_states(data):
    graph = data['graph']
    reverse, degree = ([[] for _ in graph], [len(row) for row in graph])
    for at, row in enumerate(graph):
        for child in row:
            reverse[child].append(at)
    queue = [i for i, d in enumerate(degree) if not d]
    for at in queue:
        for pre in reverse[at]:
            degree[pre] -= 1
            if degree[pre] == 0:
                queue.append(pre)
    return sorted(queue)

def solve(data):
    return solve_find_eventual_safe_states(data)
