"""number-of-longest-increasing-subsequence dsa-321-v1; algorithmic Python json-solve-v1."""
def solve_number_of_longest_increasing_subsequence(data):
    a = data['values']
    if not a:
        return '0'
    lengths, ways = ([1] * len(a), [1] * len(a))
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                if lengths[j] + 1 > lengths[i]:
                    lengths[i], ways[i] = (lengths[j] + 1, ways[j])
                elif lengths[j] + 1 == lengths[i]:
                    ways[i] += ways[j]
    longest = max(lengths)
    return str(sum((ways[i] for i in range(len(a)) if lengths[i] == longest)))

def solve(data):
    return solve_number_of_longest_increasing_subsequence(data)
