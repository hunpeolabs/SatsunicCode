"""insert-interval dsa-381-v1; algorithmic Python json-solve-v1."""
def merge_intervals(intervals, adjacent=False):
    result = []
    for start, end in sorted(intervals):
        if result and start <= result[-1][1] + adjacent:
            result[-1][1] = max(result[-1][1], end)
        else:
            result.append([start, end])
    return result

def solve_insert_interval(data):
    return merge_intervals(data['intervals'] + [data['newInterval']])

def solve(data):
    return solve_insert_interval(data)
