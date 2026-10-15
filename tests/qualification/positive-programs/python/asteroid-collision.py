"""asteroid-collision dsa-102-v1; algorithmic Python json-solve-v1."""
def solve_asteroid_collision(data):
    stack = []
    for body in data['bodies']:
        alive = True
        while alive and body < 0 and stack and (stack[-1] > 0):
            if stack[-1] < -body:
                stack.pop()
            elif stack[-1] == -body:
                stack.pop()
                alive = False
            else:
                alive = False
        if alive:
            stack.append(body)
    return stack

def solve(data):
    return solve_asteroid_collision(data)
