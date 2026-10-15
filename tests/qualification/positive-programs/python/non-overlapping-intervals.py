"""non-overlapping-intervals dsa-383-v1; algorithmic Python json-solve-v1."""
def solve_non_overlapping_intervals(data):
    end, kept = (float('-inf'), 0)
    for start, finish in sorted(data['intervals'], key=lambda row: (row[1], row[0])):
        if start >= end:
            kept += 1
            end = finish
    return len(data['intervals']) - kept

def solve(data):
    return solve_non_overlapping_intervals(data)
