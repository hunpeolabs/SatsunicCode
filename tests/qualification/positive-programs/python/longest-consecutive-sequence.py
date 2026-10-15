"""longest-consecutive-sequence dsa-029-v1; algorithmic Python json-solve-v1."""
def solve_longest_consecutive_sequence(data):
    values, best = (set(data['values']), 0)
    for value in values:
        if value - 1 not in values:
            end = value
            while end in values:
                end += 1
            best = max(best, end - value)
    return best

def solve(data):
    return solve_longest_consecutive_sequence(data)
