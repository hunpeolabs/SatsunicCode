"""maximum-subarray-min-product dsa-318-v1; algorithmic Python json-solve-v1."""
def solve_maximum_subarray_min_product(data):
    a, prefix, stack, best = (data['values'], [0], [], 0)
    for value in a:
        prefix.append(prefix[-1] + value)
    for right in range(len(a) + 1):
        while stack and (right == len(a) or a[stack[-1]] >= a[right]):
            at = stack.pop()
            left = stack[-1] if stack else -1
            best = max(best, a[at] * (prefix[right] - prefix[left + 1]))
        if right < len(a):
            stack.append(right)
    return best % 1000000007

def solve(data):
    return solve_maximum_subarray_min_product(data)
