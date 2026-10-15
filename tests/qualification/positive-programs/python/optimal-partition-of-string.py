"""optimal-partition-of-string dsa-056-v1; algorithmic Python json-solve-v1."""
def solve_optimal_partition_of_string(data):
    seen, count = (set(), 0)
    for letter in data['text']:
        if not seen or letter in seen:
            count += 1
            seen.clear()
        seen.add(letter)
    return count

def solve(data):
    return solve_optimal_partition_of_string(data)
