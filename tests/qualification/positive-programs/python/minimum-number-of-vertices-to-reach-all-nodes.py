"""minimum-number-of-vertices-to-reach-all-nodes dsa-282-v1; algorithmic Python json-solve-v1."""
def solve_minimum_number_of_vertices_to_reach_all_nodes(data):
    incoming = {b for a, b in data['edges']}
    return [i for i in range(data['n']) if i not in incoming]

def solve(data):
    return solve_minimum_number_of_vertices_to_reach_all_nodes(data)
