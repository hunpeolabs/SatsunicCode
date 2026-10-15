"""largest-rectangle-in-histogram dsa-112-v1; algorithmic Python json-solve-v1."""
def solve_largest_rectangle_in_histogram(data):
    stack, best = ([], 0)
    for i, height in enumerate(data['heights'] + [0]):
        start = i
        while stack and stack[-1][0] > height:
            previous, start = stack.pop()
            best = max(best, previous * (i - start))
        if height > 0 and (not stack or stack[-1][0] < height):
            stack.append((height, start))
    return best

def solve(data):
    return solve_largest_rectangle_in_histogram(data)
