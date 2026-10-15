"""time-needed-to-inform-all-employees dsa-193-v1; algorithmic Python json-solve-v1."""
def solve_time_needed_to_inform_all_employees(data):
    children = [[] for _ in data['manager']]
    for i, p in enumerate(data['manager']):
        if p != -1:
            children[p].append(i)
    stack, best = ([(data['head'], 0)], 0)
    while stack:
        employee, arrival = stack.pop()
        best = max(best, arrival)
        stack.extend(((child, arrival + data['informTime'][employee]) for child in children[employee]))
    return best

def solve(data):
    return solve_time_needed_to_inform_all_employees(data)
