"""design-circular-queue dsa-160-v1; algorithmic Python json-solve-v1."""
from collections import deque

def solve_design_circular_queue(data):
    queue, result, capacity = (deque(), [], data['capacity'])
    for op in data['operations']:
        action = op['op']
        if action == 'enQueue':
            possible = len(queue) < capacity
            if possible:
                queue.append(op['value'])
            result.append(possible)
        elif action == 'deQueue':
            possible = bool(queue)
            if possible:
                queue.popleft()
            result.append(possible)
        elif action == 'Front':
            result.append(queue[0] if queue else -1)
        elif action == 'Rear':
            result.append(queue[-1] if queue else -1)
        elif action == 'isEmpty':
            result.append(not queue)
        else:
            result.append(len(queue) == capacity)
    return result

def solve(data):
    return solve_design_circular_queue(data)
