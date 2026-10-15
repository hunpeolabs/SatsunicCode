"""merge-triplets-to-form-target-triplet dsa-373-v1; algorithmic Python json-solve-v1."""
def solve_merge_triplets_to_form_target_triplet(data):
    covered, target = ([False] * 3, data['target'])
    for row in data['triplets']:
        if all((v <= t for v, t in zip(row, target))):
            covered = [old or v == t for old, v, t in zip(covered, row, target)]
    return all(covered)

def solve(data):
    return solve_merge_triplets_to_form_target_triplet(data)
