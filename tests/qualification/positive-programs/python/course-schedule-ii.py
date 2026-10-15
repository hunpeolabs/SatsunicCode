"""course-schedule-ii dsa-266-v1; algorithmic Python json-solve-v1."""
def course_order(n, prerequisites):
    graph, degree = ([[] for _ in range(n)], [0] * n)
    for course, pre in prerequisites:
        graph[pre].append(course)
        degree[course] += 1
    queue = [i for i in range(n) if degree[i] == 0]
    for at in queue:
        for child in graph[at]:
            degree[child] -= 1
            if degree[child] == 0:
                queue.append(child)
    return queue

def solve_course_schedule_ii(data):
    order = course_order(data['numCourses'], data['prerequisites'])
    return order if len(order) == data['numCourses'] else []

def solve(data):
    return solve_course_schedule_ii(data)
