"""check-if-there-is-a-valid-partition-for-the-array dsa-317-v1; algorithmic Python json-solve-v1."""
def solve_check_if_there_is_a_valid_partition_for_the_array(data):
    a = data['values']
    dp = [True] + [False] * len(a)
    for n in range(2, len(a) + 1):
        if a[n - 1] == a[n - 2] and dp[n - 2]:
            dp[n] = True
        if n >= 3 and dp[n - 3]:
            x, y, z = a[n - 3:n]
            if x == y == z or (x + 1 == y and y + 1 == z):
                dp[n] = True
    return dp[-1]

def solve(data):
    return solve_check_if_there_is_a_valid_partition_for_the_array(data)
