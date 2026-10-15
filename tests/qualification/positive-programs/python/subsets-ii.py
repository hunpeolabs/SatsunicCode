"""subsets-ii dsa-237-v1; algorithmic Python json-solve-v1."""
def solve_subsets_ii(data):
    a, result, path = (sorted(data['values']), [], [])

    def visit(start):
        result.append(path[:])
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            path.append(a[i])
            visit(i + 1)
            path.pop()
    visit(0)
    return result

def solve(data):
    return solve_subsets_ii(data)
