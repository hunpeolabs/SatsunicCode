"""meeting-rooms-ii dsa-385-v1; algorithmic Python json-solve-v1."""
def solve_meeting_rooms_ii(data):
    events = sorted((event for start, end in data['intervals'] for event in ((start, 1), (end, -1))))
    active = best = 0
    for _, change in events:
        active += change
        best = max(best, active)
    return best

def solve(data):
    return solve_meeting_rooms_ii(data)
