"""design-parking-system dsa-054-v1; algorithmic Python json-solve-v1."""
def solve_design_parking_system(data):
    capacity = data['capacity']
    remaining = [capacity['big'], capacity['medium'], capacity['small']]
    result = []
    for size in data['cars']:
        index = size - 1
        if remaining[index] == 0:
            result.append(False)
        else:
            remaining[index] -= 1
            result.append(True)
    return result

def solve(data):
    return solve_design_parking_system(data)
