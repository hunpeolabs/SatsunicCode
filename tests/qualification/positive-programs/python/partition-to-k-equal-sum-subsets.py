"""partition-to-k-equal-sum-subsets dsa-248-v1; algorithmic Python json-solve-v1."""
def bucket_packing(values, k):
    if not values or len(values) < k or sum(values) % k:
        return False
    target, a = (sum(values) // k, sorted(values, reverse=True))
    if a[0] > target:
        return False
    buckets = [0] * k

    def visit(i):
        if i == len(a):
            return True
        seen = set()
        for b, total in enumerate(buckets):
            if total in seen or total + a[i] > target:
                continue
            seen.add(total)
            buckets[b] += a[i]
            if visit(i + 1):
                return True
            buckets[b] -= a[i]
        return False
    return visit(0)

def solve_partition_to_k_equal_sum_subsets(data):
    return bucket_packing(data['values'], data['k'])

def solve(data):
    return solve_partition_to_k_equal_sum_subsets(data)
