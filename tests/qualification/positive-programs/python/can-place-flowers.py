"""can-place-flowers dsa-014-v1; algorithmic Python json-solve-v1."""
def solve_can_place_flowers(data):
    bed = data['bed']
    last, count = (-2, 0)
    for index, planted in enumerate(bed):
        if planted:
            last = index
        elif index - last > 1 and (index + 1 == len(bed) or bed[index + 1] == 0):
            count += 1
            last = index
    return count >= data['count']

def solve(data):
    return solve_can_place_flowers(data)
