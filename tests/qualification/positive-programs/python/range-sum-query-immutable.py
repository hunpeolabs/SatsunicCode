"""range-sum-query-immutable dsa-018-v1; algorithmic Python json-solve-v1."""
def solve_range_sum_query_immutable(data):
    prefix = [0]
    for value in data['values']:
        prefix.append(prefix[-1] + value)
    return [prefix[right + 1] - prefix[left] for left, right in data['queries']]

def solve(data):
    return solve_range_sum_query_immutable(data)
