"""valid-parenthesis-string dsa-375-v1; algorithmic Python json-solve-v1."""
def solve_valid_parenthesis_string(data):
    low = high = 0
    for c in data['s']:
        if c == '(':
            low += 1
            high += 1
        elif c == ')':
            low = max(0, low - 1)
            high -= 1
        else:
            low = max(0, low - 1)
            high += 1
        if high < 0:
            return False
    return low == 0

def solve(data):
    return solve_valid_parenthesis_string(data)
