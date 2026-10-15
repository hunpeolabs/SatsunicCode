"""remove-all-adjacent-duplicates-in-string-ii dsa-109-v1; algorithmic Python json-solve-v1."""
def solve_remove_all_adjacent_duplicates_in_string_ii(data):
    stack, k = ([], data['k'])
    for c in data['text']:
        if stack and stack[-1][0] == c:
            stack[-1][1] += 1
        else:
            stack.append([c, 1])
        if stack[-1][1] == k:
            stack.pop()
    return ''.join((c * count for c, count in stack))

def solve(data):
    return solve_remove_all_adjacent_duplicates_in_string_ii(data)
