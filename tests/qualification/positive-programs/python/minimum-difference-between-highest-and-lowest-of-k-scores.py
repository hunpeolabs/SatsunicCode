"""minimum-difference-between-highest-and-lowest-of-k-scores dsa-063-v1; algorithmic Python json-solve-v1."""
def solve_minimum_difference_between_highest_and_lowest_of_k_scores(data):
    a, k = (sorted(data['scores']), data['k'])
    return min((a[i + k - 1] - a[i] for i in range(len(a) - k + 1)))

def solve(data):
    return solve_minimum_difference_between_highest_and_lowest_of_k_scores(data)
