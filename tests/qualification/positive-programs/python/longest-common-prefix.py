"""longest-common-prefix dsa-008-v1; algorithmic Python json-solve-v1."""
def solve_longest_common_prefix(data):
    words = data['words']
    if not words:
        return ''
    first, last = (min(words), max(words))
    index = 0
    while index < len(first) and first[index] == last[index]:
        index += 1
    return first[:index]

def solve(data):
    return solve_longest_common_prefix(data)
