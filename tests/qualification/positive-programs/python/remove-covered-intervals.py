"""remove-covered-intervals dsa-386-v1; algorithmic Python json-solve-v1."""
def solve_remove_covered_intervals(data):
    furthest, count = (float('-inf'), 0)
    for start, end in sorted(data['intervals'], key=lambda row: (row[0], -row[1])):
        if end > furthest:
            count += 1
            furthest = end
    return count

def solve(data):
    return solve_remove_covered_intervals(data)
