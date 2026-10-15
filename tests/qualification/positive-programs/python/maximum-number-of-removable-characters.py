"""maximum-number-of-removable-characters dsa-132-v1; algorithmic Python json-solve-v1."""
def solve_maximum_number_of_removable_characters(data):
    text, pattern, removable = (data['text'], data['pattern'], data['removable'])
    order = [len(removable)] * len(text)
    for i, position in enumerate(removable):
        order[position] = i

    def survives(count):
        matched = 0
        for i, char in enumerate(text):
            if order[i] >= count and matched < len(pattern) and (char == pattern[matched]):
                matched += 1
        return matched == len(pattern)
    low, high = (0, len(removable))
    while low < high:
        mid = (low + high + 1) // 2
        if survives(mid):
            low = mid
        else:
            high = mid - 1
    return low

def solve(data):
    return solve_maximum_number_of_removable_characters(data)
