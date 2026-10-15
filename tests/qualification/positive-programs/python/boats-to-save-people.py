"""boats-to-save-people dsa-077-v1; algorithmic Python json-solve-v1."""
def solve_boats_to_save_people(data):
    a, limit = (sorted(data['weights']), data['limit'])
    i, j, count = (0, len(a) - 1, 0)
    while i <= j:
        if i < j and a[i] + a[j] <= limit:
            i += 1
        j -= 1
        count += 1
    return count

def solve(data):
    return solve_boats_to_save_people(data)
