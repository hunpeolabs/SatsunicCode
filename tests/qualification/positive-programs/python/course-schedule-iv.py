"""course-schedule-iv dsa-267-v1; algorithmic Python json-solve-v1."""
def solve_course_schedule_iv(data):
    n = data['numCourses']
    reach = [[False] * n for _ in range(n)]
    for course, pre in data['prerequisites']:
        reach[pre][course] = True
    for mid in range(n):
        for a in range(n):
            if reach[a][mid]:
                for b in range(n):
                    reach[a][b] |= reach[mid][b]
    return [reach[a][b] for a, b in data['queries']]

def solve(data):
    return solve_course_schedule_iv(data)
