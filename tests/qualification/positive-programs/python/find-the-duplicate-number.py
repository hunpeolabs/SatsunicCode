"""find-the-duplicate-number dsa-154-v1; algorithmic Python json-solve-v1."""
def solve_find_the_duplicate_number(data):
    a, slow, fast = (data['values'], 0, 0)
    while True:
        slow, fast = (a[slow], a[a[fast]])
        if slow == fast:
            break
    slow = 0
    while slow != fast:
        slow, fast = (a[slow], a[fast])
    return slow

def solve(data):
    return solve_find_the_duplicate_number(data)
