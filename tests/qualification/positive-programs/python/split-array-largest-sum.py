"""split-array-largest-sum dsa-135-v1; algorithmic Python json-solve-v1."""
def capacity_search(a, groups):
    low, high = (max(a), sum(a))
    while low < high:
        capacity = (low + high) // 2
        used, total = (1, 0)
        for value in a:
            if total + value > capacity:
                used += 1
                total = 0
            total += value
        if used <= groups:
            high = capacity
        else:
            low = capacity + 1
    return low

def solve_split_array_largest_sum(data):
    return capacity_search(data['values'], data['parts'])

def solve(data):
    return solve_split_array_largest_sum(data)
