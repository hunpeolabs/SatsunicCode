"""reorder-routes-to-make-all-paths-lead-to-the-city-zero dsa-259-v1; algorithmic Python json-solve-v1."""
def solve_reorder_routes_to_make_all_paths_lead_to_the_city_zero(data):
    graph = [[] for _ in range(data['n'])]
    for a, b in data['connections']:
        graph[a].append((b, 1))
        graph[b].append((a, 0))
    seen, queue, cost = ({0}, [0], 0)
    for at in queue:
        for child, reverse in graph[at]:
            if child not in seen:
                seen.add(child)
                queue.append(child)
                cost += reverse
    return cost

def solve(data):
    return solve_reorder_routes_to_make_all_paths_lead_to_the_city_zero(data)
