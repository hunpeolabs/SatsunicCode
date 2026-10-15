"""remove-duplicates-from-sorted-array-ii dsa-069-v1; algorithmic Python json-solve-v1."""
def solve_remove_duplicates_from_sorted_array_ii(data):
    result = []
    for v in data['values']:
        if len(result) < 2 or result[-2] != v:
            result.append(v)
    return result

def solve(data):
    return solve_remove_duplicates_from_sorted_array_ii(data)
