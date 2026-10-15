"""find-closest-node-to-given-two-nodes dsa-275-v1; algorithmic Python json-solve-v1."""
def solve_find_closest_node_to_given_two_nodes(data):
    edges = data['edges']

    def distances(start):
        result, step = ([-1] * len(edges), 0)
        while start != -1 and result[start] == -1:
            result[start] = step
            step += 1
            start = edges[start]
        return result
    a, b = (distances(data['node1']), distances(data['node2']))
    candidates = [(max(a[i], b[i]), i) for i in range(len(edges)) if a[i] >= 0 and b[i] >= 0]
    return min(candidates)[1] if candidates else -1

def solve(data):
    return solve_find_closest_node_to_given_two_nodes(data)
