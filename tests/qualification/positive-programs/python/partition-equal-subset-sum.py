"""partition-equal-subset-sum dsa-311-v1; algorithmic Python json-solve-v1."""
def solve_partition_equal_subset_sum(data):
    total, reachable = (sum(data['values']), 1)
    if total % 2:
        return False
    for value in data['values']:
        reachable |= reachable << value
    return bool(reachable >> total // 2 & 1)

def solve(data):
    return solve_partition_equal_subset_sum(data)
