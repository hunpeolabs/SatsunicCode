"""number-of-subsequences-that-satisfy-the-given-sum-condition dsa-074-v1; algorithmic Python json-solve-v1."""
def solve_number_of_subsequences_that_satisfy_the_given_sum_condition(data):
    a, target, mod = (sorted(data['values']), data['target'], 1000000007)
    i, j, total = (0, len(a) - 1, 0)
    powers = [1]
    for _ in a:
        powers.append(powers[-1] * 2 % mod)
    while i <= j:
        if a[i] + a[j] <= target:
            total = (total + powers[j - i]) % mod
            i += 1
        else:
            j -= 1
    return total

def solve(data):
    return solve_number_of_subsequences_that_satisfy_the_given_sum_condition(data)
