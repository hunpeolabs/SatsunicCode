"""count-ways-to-build-good-strings dsa-326-v1; algorithmic Python json-solve-v1."""
def solve_count_ways_to_build_good_strings(data):
    dp = [0] * (data['high'] + 1)
    dp[0] = 1
    mod = 1000000007
    for size in range(1, len(dp)):
        dp[size] = sum((dp[size - step] for step in (data['zero'], data['one']) if size >= step)) % mod
    return sum(dp[data['low']:]) % mod

def solve(data):
    return solve_count_ways_to_build_good_strings(data)
