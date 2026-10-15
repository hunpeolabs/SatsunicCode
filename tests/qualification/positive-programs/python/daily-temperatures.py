"""daily-temperatures dsa-103-v1; algorithmic Python json-solve-v1."""
def solve_daily_temperatures(data):
    a = data['temperatures']
    result, stack = ([0] * len(a), [])
    for i, value in enumerate(a):
        while stack and a[stack[-1]] < value:
            j = stack.pop()
            result[j] = i - j
        stack.append(i)
    return result

def solve(data):
    return solve_daily_temperatures(data)
