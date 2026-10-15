"""combination-sum-ii dsa-238-v1; algorithmic Python json-solve-v1."""
def combination_search(values, target, reusable):
    a, result, path = (sorted(values), [], [])

    def visit(start, remaining):
        if remaining == 0:
            result.append(path[:])
            return
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            if a[i] > remaining:
                break
            path.append(a[i])
            visit(i if reusable else i + 1, remaining - a[i])
            path.pop()
    visit(0, target)
    return result

def solve_combination_sum_ii(data):
    return combination_search(data['values'], data['target'], False)

def solve(data):
    return solve_combination_sum_ii(data)
