"""data-stream-as-disjoint-intervals dsa-388-v1; algorithmic Python json-solve-v1."""
def merge_intervals(intervals, adjacent=False):
    result = []
    for start, end in sorted(intervals):
        if result and start <= result[-1][1] + adjacent:
            result[-1][1] = max(result[-1][1], end)
        else:
            result.append([start, end])
    return result

def solve_data_stream_as_disjoint_intervals(data):
    values, result = (set(), [])
    for op in data['operations']:
        if op['op'] == 'add':
            values.add(op['value'])
            result.append(None)
        else:
            result.append(merge_intervals([[value, value] for value in values], True))
    return result

def solve(data):
    return solve_data_stream_as_disjoint_intervals(data)
