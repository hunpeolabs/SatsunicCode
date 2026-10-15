"""minimum-time-to-collect-all-apples-in-a-tree dsa-186-v1; algorithmic Python json-solve-v1."""
def solve_minimum_time_to_collect_all_apples_in_a_tree(data):
    graph, parent, order = ([[] for _ in range(data['n'])], [-1] * data['n'], [0])
    for a, b in data['edges']:
        graph[a].append(b)
        graph[b].append(a)
    parent[0] = 0
    for at in order:
        for child in graph[at]:
            if parent[child] == -1:
                parent[child] = at
                order.append(child)
    needed, total = (data['hasApple'][:], 0)
    for at in reversed(order[1:]):
        if needed[at]:
            total += 2
            needed[parent[at]] = True
    return total

def solve(data):
    return solve_minimum_time_to_collect_all_apples_in_a_tree(data)
