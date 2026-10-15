"""evaluate-reverse-polish-notation dsa-098-v1; algorithmic Python json-solve-v1."""
def solve_evaluate_reverse_polish_notation(data):
    stack = []
    for token in data['tokens']:
        if token not in ('+', '-', '*', '/'):
            stack.append(int(token))
            continue
        b, a = (stack.pop(), stack.pop())
        if token == '+':
            value = a + b
        elif token == '-':
            value = a - b
        elif token == '*':
            value = a * b
        else:
            value = abs(a) // abs(b) * (-1 if (a < 0) != (b < 0) else 1)
        stack.append(value)
    return stack[0]

def solve(data):
    return solve_evaluate_reverse_polish_notation(data)
