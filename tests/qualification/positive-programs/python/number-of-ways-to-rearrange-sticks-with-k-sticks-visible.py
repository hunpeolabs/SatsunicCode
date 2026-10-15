"""number-of-ways-to-rearrange-sticks-with-k-sticks-visible dsa-353-v1; algorithmic Python json-solve-v1."""
MOD = 1000000007

def solve_number_of_ways_to_rearrange_sticks_with_k_sticks_visible(data):
    n, k = (data['n'], data['k'])
    previous = [1] + [0] * k
    for size in range(1, n + 1):
        following = [0] * (k + 1)
        for visible in range(1, min(size, k) + 1):
            following[visible] = (previous[visible - 1] + (size - 1) * previous[visible]) % MOD
        previous = following
    return previous[k]

def solve(data):
    return solve_number_of_ways_to_rearrange_sticks_with_k_sticks_visible(data)
