"""4sum dsa-072-v1; algorithmic Python json-solve-v1."""
def k_sum(a, target, k):
    if k == 2:
        result = []
        left, right = (0, len(a) - 1)
        while left < right:
            total = a[left] + a[right]
            if total == target:
                lo, hi = (a[left], a[right])
                result.append([lo, hi])
                while left < right and a[left] == lo:
                    left += 1
                while left < right and a[right] == hi:
                    right -= 1
            elif total < target:
                left += 1
            else:
                right -= 1
        return result
    result = []
    for i in range(len(a) - k + 1):
        if i and a[i] == a[i - 1]:
            continue
        result.extend(([a[i]] + rest for rest in k_sum(a[i + 1:], target - a[i], k - 1)))
    return result

def solve_4sum(data):
    return k_sum(sorted(data['values']), data['target'], 4)

def solve(data):
    return solve_4sum(data)
