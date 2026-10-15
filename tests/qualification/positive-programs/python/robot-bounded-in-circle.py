"""robot-bounded-in-circle dsa-408-v1; algorithmic Python json-solve-v1."""
def solve_robot_bounded_in_circle(data):
    directions = ((0, 1), (1, 0), (0, -1), (-1, 0))
    x = y = direction = 0
    for instruction in data['instructions']:
        if instruction == 'L':
            direction = (direction - 1) % 4
        elif instruction == 'R':
            direction = (direction + 1) % 4
        else:
            dx, dy = directions[direction]
            x, y = (x + dx, y + dy)
    return x == 0 and y == 0 or direction != 0

def solve(data):
    return solve_robot_bounded_in_circle(data)
