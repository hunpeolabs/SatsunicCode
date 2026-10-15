"""is-subsequence dsa-005-v2; algorithmic Python json-solve-v1."""
def solve_is_subsequence(data):
    small = data['small']
    index = 0
    for letter in data['large']:
        if index < len(small) and small[index] == letter:
            index += 1
    return index == len(small)

def solve(data):
    return solve_is_subsequence(data)
