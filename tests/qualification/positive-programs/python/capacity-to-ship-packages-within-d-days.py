"""capacity-to-ship-packages-within-d-days dsa-121-v1; algorithmic Python json-solve-v1."""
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

def solve_capacity_to_ship_packages_within_d_days(data):
    return capacity_search(data['weights'], data['days'])

def solve(data):
    return solve_capacity_to_ship_packages_within_d_days(data)
