"""trapping-rain-water dsa-078-v1; algorithmic Python json-solve-v1."""
def solve_trapping_rain_water(data):
    a = data['heights']
    left, right, lo, hi, total = (0, len(a) - 1, 0, 0, 0)
    while left <= right:
        lo, hi = (max(lo, a[left]), max(hi, a[right]))
        if lo <= hi:
            total += lo - a[left]
            left += 1
        else:
            total += hi - a[right]
            right -= 1
    return total

def solve(data):
    return solve_trapping_rain_water(data)
