"""happy-number dsa-398-v1; algorithmic Python json-solve-v1."""
def solve_happy_number(data):
    seen, value = (set(), data['number'])
    while value != 1 and value not in seen:
        seen.add(value)
        total = 0
        while value:
            total += (value % 10) ** 2
            value //= 10
        value = total
    return value == 1

def solve(data):
    return solve_happy_number(data)
