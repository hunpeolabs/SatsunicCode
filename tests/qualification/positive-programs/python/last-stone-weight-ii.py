"""last-stone-weight-ii dsa-338-v1; algorithmic Python json-solve-v1."""
def solve_last_stone_weight_ii(data):
    total, reachable = (sum(data['stones']), 1)
    for stone in data['stones']:
        reachable |= reachable << stone
    for value in range(total // 2, -1, -1):
        if reachable >> value & 1:
            return total - 2 * value
    return total

def solve(data):
    return solve_last_stone_weight_ii(data)
