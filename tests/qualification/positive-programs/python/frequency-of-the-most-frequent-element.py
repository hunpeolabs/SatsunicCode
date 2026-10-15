"""frequency-of-the-most-frequent-element dsa-085-v1; algorithmic Python json-solve-v1."""
def solve_frequency_of_the_most_frequent_element(data):
    a, k = (sorted(data['values']), data['k'])
    left = total = best = 0
    for right, value in enumerate(a):
        total += value
        while value * (right - left + 1) - total > k:
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best

def solve(data):
    return solve_frequency_of_the_most_frequent_element(data)
