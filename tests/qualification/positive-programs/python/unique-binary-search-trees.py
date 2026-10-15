"""unique-binary-search-trees dsa-198-v1; algorithmic Python json-solve-v1."""
def solve_unique_binary_search_trees(data):
    count = 1
    for i in range(data['n']):
        count = count * 2 * (2 * i + 1) // (i + 2)
    return str(count)

def solve(data):
    return solve_unique_binary_search_trees(data)
