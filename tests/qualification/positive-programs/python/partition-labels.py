"""partition-labels dsa-374-v1; algorithmic Python json-solve-v1."""
def solve_partition_labels(data):
    text, result = (data['s'], [])
    last = {c: i for i, c in enumerate(text)}
    end = start = 0
    for i, c in enumerate(text):
        end = max(end, last[c])
        if i == end:
            result.append(end - start + 1)
            start = i + 1
    return result

def solve(data):
    return solve_partition_labels(data)
