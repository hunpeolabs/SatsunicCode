"""open-the-lock dsa-263-v1; algorithmic Python json-solve-v1."""
def solve_open_the_lock(data):
    blocked, target = ({int(v) for v in data['deadends']}, int(data['target']))
    if 0 in blocked or target in blocked:
        return -1
    seen, queue = ({0}, [(0, 0)])
    for at, distance in queue:
        if at == target:
            return distance
        for place in (1, 10, 100, 1000):
            digit = at // place % 10
            for child in (at + (-9 if digit == 9 else 1) * place, at + (9 if digit == 0 else -1) * place):
                if child not in seen and child not in blocked:
                    seen.add(child)
                    queue.append((child, distance + 1))
    return -1

def solve(data):
    return solve_open_the_lock(data)
