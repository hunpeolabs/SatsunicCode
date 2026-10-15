"""implement-stack-using-queues dsa-096-v1; algorithmic Python json-solve-v1."""
from collections import deque

def solve_implement_stack_using_queues(data):
    queue, result = (deque(), [])
    for op in data['operations']:
        action = op['op']
        if action == 'push':
            queue.append(op['value'])
            for _ in range(len(queue) - 1):
                queue.append(queue.popleft())
            result.append(None)
        elif action == 'pop':
            result.append(queue.popleft() if queue else None)
        elif action == 'top':
            result.append(queue[0] if queue else None)
        else:
            result.append(not queue)
    return result

def solve(data):
    return solve_implement_stack_using_queues(data)
