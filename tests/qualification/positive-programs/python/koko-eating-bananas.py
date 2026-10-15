"""koko-eating-bananas dsa-125-v1; algorithmic Python json-solve-v1."""
def solve_koko_eating_bananas(data):
    low, high = (1, max(data['piles']))
    while low < high:
        mid = (low + high) // 2
        if sum(((p + mid - 1) // mid for p in data['piles'])) <= data['hours']:
            high = mid
        else:
            low = mid + 1
    return low

def solve(data):
    return solve_koko_eating_bananas(data)
