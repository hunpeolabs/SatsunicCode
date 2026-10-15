"""online-stock-span dsa-104-v1; algorithmic Python json-solve-v1."""
def solve_online_stock_span(data):
    stack, result = ([], [])
    for value in data['prices']:
        span = 1
        while stack and stack[-1][0] <= value:
            span += stack.pop()[1]
        stack.append((value, span))
        result.append(span)
    return result

def solve(data):
    return solve_online_stock_span(data)
