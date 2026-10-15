"""meeting-rooms dsa-384-v1; algorithmic Python json-solve-v1."""
def solve_meeting_rooms(data):
    intervals = sorted(data['intervals'])
    return all((intervals[i][0] >= intervals[i - 1][1] for i in range(1, len(intervals))))

def solve(data):
    return solve_meeting_rooms(data)
