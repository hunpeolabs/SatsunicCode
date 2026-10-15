"""maximum-points-you-can-obtain-from-cards dsa-372-v1; algorithmic Python json-solve-v1."""
def solve_maximum_points_you_can_obtain_from_cards(data):
    a, k = (data['cards'], data['k'])
    width, total = (len(a) - k, sum(a))
    if width == 0:
        return total
    window = minimum = sum(a[:width])
    for i in range(width, len(a)):
        window += a[i] - a[i - width]
        minimum = min(minimum, window)
    return total - minimum

def solve(data):
    return solve_maximum_points_you_can_obtain_from_cards(data)
