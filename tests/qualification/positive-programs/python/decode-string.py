"""decode-string dsa-107-v1; algorithmic Python json-solve-v1."""
def solve_decode_string(data):
    stack, current, count = ([], '', 0)
    for c in data['encoded']:
        if c.isdigit():
            count = count * 10 + int(c)
        elif c == '[':
            stack.append((current, count))
            current, count = ('', 0)
        elif c == ']':
            prefix, repeats = stack.pop()
            current = prefix + current * repeats
        else:
            current += c
    return current

def solve(data):
    return solve_decode_string(data)
